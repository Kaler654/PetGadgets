from rest_framework import serializers
from decimal import Decimal
from django.db import transaction

from .models import (
    Category, Brand, Product, Size, Stock, Cart, Order,
    OrderItem, Review, Payment, MainBanner, PrivacyPolicy, ProductImage, GalleryImage
)
from users.serializers import UserSerializer

class GalleryImageSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryImage
        fields = [
            'id',
            'user',
            'image',        # сюда прилетает файл
            'image_url',    # а тут отдаём полный URL
            'product',
            'bounding_box',
            'is_moderated',
            'created_at',
        ]
        read_only_fields = ['is_moderated', 'bounding_box', 'user']

    def get_image_url(self, obj):
        request = self.context.get("request")
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None



class CategorySerializer(serializers.ModelSerializer):
    """Сериализатор для категорий товаров."""
    class Meta:
        model = Category
        fields = '__all__'


class ProductImageSerializer(serializers.ModelSerializer):
    """Сериализатор изображений товаров."""
    image = serializers.ImageField(use_url=True)

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'is_main']


class BrandSerializer(serializers.ModelSerializer):
    """Сериализатор брендов."""
    class Meta:
        model = Brand
        fields = '__all__'


class SizeSerializer(serializers.ModelSerializer):
    """Сериализатор размеров товаров."""
    class Meta:
        model = Size
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    """Сериализатор товаров с дополнительными полями и вложенными сериализаторами."""
    avg_rating = serializers.FloatField(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    sizes = serializers.SerializerMethodField()
    sold_count = serializers.IntegerField(read_only=True)

    brand = BrandSerializer(read_only=True)
    brand_id = serializers.PrimaryKeyRelatedField(
        queryset=Brand.objects.all(), source='brand', write_only=True
    )
    gender = serializers.ChoiceField(choices=Product.GENDER_CHOICES)
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source='category', write_only=True
    )

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'price', 'description', 'avg_rating', 'images', 'sizes',
            'sold_count', 'brand', 'brand_id', 'category', 'category_id', 'gender'
        ]

    def get_sizes(self, obj: Product) -> list:
        """
        Получение размеров с положительным количеством на складе.

        Args:
            obj (Product): Объект товара.

        Returns:
            list: Список сериализованных размеров.
        """
        stocks = obj.stock.filter(quantity__gt=0).select_related('size')
        sizes = [stock.size for stock in stocks]
        return SizeSerializer(sorted(sizes, key=lambda s: s.size), many=True).data


class CheckoutSerializer(serializers.Serializer):
    """Сериализатор оформления заказа."""
    full_name = serializers.CharField(max_length=255)
    phone = serializers.CharField(max_length=20)
    address = serializers.CharField(max_length=500)
    payment_method = serializers.ChoiceField(
        choices=[('card', 'Карта'), ('paypal', 'PayPal'), ('crypto', 'Криптовалюта')],
        required=True
    )

    def validate(self, data: dict) -> dict:
        """
        Валидация корзины пользователя.

        Args:
            data (dict): Входные данные.

        Returns:
            dict: Валидированные данные.
        """
        user = self.context['request'].user
        cart_items = Cart.objects.filter(user=user).select_related('product', 'size')

        if not cart_items.exists():
            raise serializers.ValidationError("Корзина пуста")

        self.cart_items = cart_items
        self.total_price = sum(
            Decimal(item.product.price) * item.quantity for item in cart_items
        )
        return data

    def create(self, validated_data: dict) -> Order:
        """
        Создание заказа и проведение транзакции.

        Args:
            validated_data (dict): Валидированные данные заказа.

        Returns:
            Order: Созданный заказ.
        """
        user = self.context['request'].user
        payment_method = validated_data['payment_method']
        full_name = validated_data['full_name']
        phone = validated_data['phone']
        address = validated_data['address']

        with transaction.atomic():
            order = Order.objects.create(
                user=user,
                total_price=self.total_price,
                status='pending',
                full_name=full_name,
                phone=phone,
                address=address,
            )

            for item in self.cart_items:
                stock = Stock.objects.select_for_update().filter(
                    product=item.product,
                    size=item.size
                ).first()

                if not stock:
                    raise serializers.ValidationError(
                        f"Нет в наличии: {item.product.name} размер {item.size.size}"
                    )

                if stock.quantity < item.quantity:
                    raise serializers.ValidationError(
                        f"Недостаточно на складе: {item.product.name} размер {item.size.size}"
                    )

                stock.quantity -= item.quantity
                stock.save()

                OrderItem.objects.create(
                    order=order,
                    product=item.product,
                    size=item.size,
                    quantity=item.quantity,
                    price=item.product.price
                )

            Payment.objects.create(
                order=order,
                payment_method=payment_method,
                status='pending'
            )

            self.cart_items.delete()
            return order


class StockSerializer(serializers.ModelSerializer):
    """Сериализатор складских остатков."""
    class Meta:
        model = Stock
        fields = 'id', 'quantity', 'product', 'size'


class CartSerializer(serializers.ModelSerializer):
    """Сериализатор корзины пользователя."""
    size = SizeSerializer(read_only=True)
    size_id = serializers.PrimaryKeyRelatedField(source='size', queryset=Size.objects.all(), write_only=True)
    id = serializers.ReadOnlyField()

    class Meta:
        model = Cart
        fields = ['id', 'product', 'size', 'size_id', 'quantity', 'user']
        read_only_fields = ('user',)
    
    def validate(self, data: dict) -> dict:
        product = data.get('product') or getattr(self.instance, 'product', None)
        size = data.get('size') or getattr(self.instance, 'size', None)
        quantity = data.get('quantity') or getattr(self.instance, 'quantity', None)

        # Если PATCH и обновляется только quantity — product и size не передаются, но должны быть в instance
        if not product or not size:
            raise serializers.ValidationError("Невозможно определить товар или размер.")

        try:
            stock = Stock.objects.get(product=product, size=size)
        except Stock.DoesNotExist:
            raise serializers.ValidationError(f"Товар {product.name} размер {size.size} отсутствует на складе.")

        user = self.context['request'].user
        existing = Cart.objects.filter(user=user, product=product, size=size).first()
        
        # В случае PATCH — избежать удвоения количества
        if self.instance:
            total_quantity = quantity
        else:
            total_quantity = quantity + (existing.quantity if existing else 0)

        if total_quantity > stock.quantity:
            raise serializers.ValidationError(
                f"В наличии только {stock.quantity} единиц товара {product.name} размера {size.size}"
            )

        return data


    def create(self, validated_data: dict) -> Cart:
        print("CREATE DATA:", validated_data)
        """
        Создание или обновление записи в корзине.

        Args:
            validated_data (dict): Валидированные данные.

        Returns:
            Cart: Объект корзины.
        """
        validated_data['user'] = self.context['request'].user
        user = validated_data['user']
        product = validated_data['product']
        size = validated_data['size']
        

        existing = Cart.objects.filter(user=user, product=product, size=size).first()

        if existing:
            existing.quantity += validated_data['quantity']
            existing.save()
            return existing

        return super().create(validated_data)


class OrderItemSerializer(serializers.ModelSerializer):
    """Сериализатор элемента заказа."""
    size = serializers.SerializerMethodField()
    product = ProductSerializer(read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'size', 'quantity', 'price']

    def get_size(self, obj: OrderItem) -> str:
        """
        Получение текстового представления размера.

        Args:
            obj (OrderItem): Элемент заказа.

        Returns:
            str: Размер.
        """
        return str(obj.size)


class OrderSerializer(serializers.ModelSerializer):
    """Сериализатор заказа."""
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = '__all__'
        read_only_fields = ['id', 'user', 'items', 'total_price', 'created_at']


class ReviewSerializer(serializers.ModelSerializer):
    """Сериализатор отзывов товаров."""
    user = UserSerializer(read_only=True)

    class Meta:
        model = Review
        fields = ['id', 'rating', 'text', 'created_at', 'user', 'product']

    def validate(self, data: dict) -> dict:
        """
        Проверка наличия заказа и уникальности отзыва.

        Args:
            data (dict): Данные отзыва.

        Returns:
            dict: Валидированные данные.
        """
        user = self.context['request'].user
        product = data.get('product')

        has_ordered = OrderItem.objects.filter(
            order__user=user,
            product=product
        ).exists()

        if not has_ordered:
            raise serializers.ValidationError("Вы можете оставить отзыв только на товары, которые покупали.")

        if Review.objects.filter(user=user, product=product).exists():
            raise serializers.ValidationError("Вы уже оставляли отзыв на этот товар.")

        return data


class PaymentSerializer(serializers.ModelSerializer):
    """Сериализатор платежей."""
    class Meta:
        model = Payment
        fields = '__all__'


class MainBannerSerializer(serializers.ModelSerializer):
    """Сериализатор главного баннера."""
    class Meta:
        model = MainBanner
        fields = '__all__'


class PrivacyPolicySerializer(serializers.ModelSerializer):
    """Сериализатор политики конфиденциальности."""
    class Meta:
        model = PrivacyPolicy
        fields = '__all__'


class FilterOptionsSerializer(serializers.Serializer):
    """Сериализатор фильтров для поиска товаров."""
    brands = serializers.ListField(child=serializers.CharField())
    categories = serializers.ListField(child=serializers.CharField())
    colors = serializers.ListField(child=serializers.CharField())
    genders = serializers.ListField(
        child=serializers.DictField(child=serializers.CharField())
    )
    sizes = serializers.ListField(child=serializers.CharField())
