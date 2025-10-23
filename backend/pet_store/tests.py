from decimal import Decimal
from typing import Optional
from django.test import TestCase
from django.core.exceptions import ValidationError
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from .models import User, Category, Brand, Product, Size, Stock, Order, Review

User = get_user_model()


class OrderModelValidationTests(TestCase):
    def setUp(self) -> None:
        """
        Создаёт тестового пользователя для проверки модели заказа.
        """
        self.user = User.objects.create_user(username='testuser', password='password123')

    def test_order_total_price_cannot_be_zero(self) -> None:
        """
        Проверяет, что при total_price == 0 выбрасывается ValidationError.
        """
        order = Order(
            user=self.user,
            total_price=Decimal('0.00'),
            full_name='Иван Иванов',
            phone='+79991234567',
            address='Москва, ул. Тестовая, д.1',
            status='pending'
        )
        with self.assertRaises(ValidationError) as context:
            order.full_clean()
        self.assertIn('total_price', context.exception.message_dict)

    def test_order_total_price_cannot_be_negative(self) -> None:
        """
        Проверяет, что при total_price < 0 выбрасывается ValidationError.
        """
        order = Order(
            user=self.user,
            total_price=Decimal('-10.00'),
            full_name='Иван Иванов',
            phone='+79991234567',
            address='Москва, ул. Тестовая, д.1',
            status='pending'
        )
        with self.assertRaises(ValidationError) as context:
            order.full_clean()
        self.assertIn('total_price', context.exception.message_dict)


class ProductAPITests(TestCase):
    def setUp(self) -> None:
        """
        Настраивает тестовый клиент и необходимые объекты для тестирования API товаров.
        """
        self.client = APIClient()
        self.brand = Brand.objects.create(name="TestBrand")
        self.category = Category.objects.create(name="TestCategory", slug="test-category")
        self.product1 = Product.objects.create(name="Товар 1", brand=self.brand, category=self.category, price=100)
        self.product2 = Product.objects.create(name="Товар 2", brand=self.brand, category=self.category, price=150)

    def test_product_list_returns_all(self) -> None:
        """
        Проверяет, что API возвращает все созданные товары.
        """
        url = reverse('product-list')
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertGreaterEqual(len(data), 2)
        names = [item['name'] for item in data]
        self.assertIn("Товар 1", names)
        self.assertIn("Товар 2", names)


class ProductShopTests(APITestCase):
    def setUp(self) -> None:
        """
        Создаёт аутентифицированного пользователя, категории, бренд, товар, размер и запас на складе.
        """
        self.user = User.objects.create_user(username='testuser', password='testpass')
        self.client.force_authenticate(user=self.user)
        self.category = Category.objects.create(name='Гаджеты')
        self.brand = Brand.objects.create(name='PetTech')
        self.product = Product.objects.create(name="Умный ошейник", brand=self.brand, category=self.category, price=100)
        self.size = Size.objects.create(size=42)
        Stock.objects.create(product=self.product, size=self.size, quantity=10)

    def test_add_product_to_cart(self) -> None:
        """
        Проверяет успешное добавление товара в корзину через API.
        """
        url = reverse('cart-list')
        data = {
            "product": self.product.id,
            "size_id": self.size.id,
            "quantity": 2
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('id', response.data)
        self.assertEqual(response.data['product'], self.product.id)
        self.assertEqual(response.data['quantity'], 2)

    def test_create_order(self) -> None:
        """
        Проверяет создание заказа на основе содержимого корзины.
        """
        cart_url = reverse('cart-list')
        self.client.post(cart_url, {
            "product": self.product.id,
            "size_id": self.size.id,
            "quantity": 1
        }, format='json')

        order_url = reverse('checkout-list')
        order_data = {
            "full_name": "Иван Иванов",
            "phone": "+79991234567",
            "address": "ул. Тестовая, д.1",
            "payment_method": "card"
        }
        response = self.client.post(order_url, order_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        order_id: int = response.data['order_id']
        order: Order = Order.objects.get(id=order_id)
        self.assertEqual(order.user, self.user)
        self.assertEqual(order.status, 'pending')

    def test_filter_products_by_category(self) -> None:
        """
        Проверяет фильтрацию списка товаров по категории.
        """
        url = reverse('product-list')
        response = self.client.get(url, {'category': self.category.id})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        for item in data:
            self.assertEqual(item['category'], self.category.id)


class UserModelTest(TestCase):
    def test_create_user(self) -> None:
        """
        Проверяет создание пользователя и корректность строкового представления.
        """
        user = User.objects.create_user(username='testuser', password='pass123')
        self.assertEqual(str(user), 'testuser')
        self.assertIsNotNone(user.date_joined)


class CategoryModelTest(TestCase):
    def test_str_and_ordering(self) -> None:
        """
        Проверяет строковое представление и порядок сортировки категорий.
        """
        c1 = Category.objects.create(name="Alpha", slug="alpha")
        c2 = Category.objects.create(name="Beta", slug="beta")
        self.assertEqual(str(c1), "Alpha")
        qs = Category.objects.all()
        self.assertEqual(list(qs), [c1, c2]) 


class BrandModelTest(TestCase):
    def test_str_and_ordering(self) -> None:
        """
        Проверяет строковое представление и порядок сортировки брендов.
        """
        b1 = Brand.objects.create(name="PetTech")
        b2 = Brand.objects.create(name="SmartPet")
        self.assertEqual(str(b1), "PetTech")
        qs = Brand.objects.all()
        self.assertEqual(list(qs), sorted([b1, b2], key=lambda x: x.name))


class ProductModelTest(TestCase):
    def setUp(self) -> None:
        """
        Создаёт объекты для тестирования модели товаров и размеров.
        """
        self.brand = Brand.objects.create(name="PetTech")
        self.category = Category.objects.create(name="GPS трекеры", slug="gps-trackers")
        self.size_42 = Size.objects.create(size=42)
        self.size_43 = Size.objects.create(size=43)

    def test_available_manager(self) -> None:
        """
        Проверяет работу менеджера available, который должен возвращать только товары с доступным складом.
        """
        product1 = Product.objects.create(name="Товар 1", brand=self.brand, category=self.category, price=100, gender='U')
        product2 = Product.objects.create(name="Товар 2", brand=self.brand, category=self.category, price=150, gender='U')

        Stock.objects.create(product=product1, size=self.size_42, quantity=5)
        Stock.objects.create(product=product2, size=self.size_43, quantity=0)

        available = Product.objects.available()
        self.assertIn(product1, available)
        self.assertNotIn(product2, available)


class StockModelTest(TestCase):
    def setUp(self) -> None:
        """
        Создаёт объекты для тестирования модели склада.
        """
        self.brand = Brand.objects.create(name="PetTech")
        self.category = Category.objects.create(name="Ошейники", slug="collars")
        self.product = Product.objects.create(name="Умный ошейник", brand=self.brand, category=self.category, price=100, gender='U')
        self.size = Size.objects.create(size=40)

    def test_str(self) -> None:
        """
        Проверяет корректность строкового представления объекта Stock.
        """
        stock = Stock.objects.create(product=self.product, size=self.size, quantity=7)
        self.assertEqual(str(stock), f"{self.product.name} - {self.size.size} : 7 шт.")


class OrderModelTest(TestCase):
    def setUp(self) -> None:
        """
        Создаёт пользователя, бренд, категорию, товар и размер для тестов модели заказа.
        """
        self.user = User.objects.create_user(username='user1', password='pass')
        self.brand = Brand.objects.create(name="PetTech")
        self.category = Category.objects.create(name="Автокормушки", slug="feeders")
        self.product = Product.objects.create(name="Автокормушка Pro", brand=self.brand, category=self.category, price=100, gender='U')
        self.size = Size.objects.create(size=40)

    def test_order_str_and_clean(self) -> None:
        """
        Проверяет строковое представление заказа и валидацию total_price.
        """
        order = Order(
            user=self.user,
            total_price=Decimal('150.00'),
            full_name='John Doe',
            phone='1234567890',
            address='Test Address',
            status='pending'
        )
        order.full_clean()
        order.save()
        self.assertTrue(str(order).startswith("Заказ #"))

        order_bad = Order(
            user=self.user,
            total_price=Decimal('0'),
            full_name='Jane Doe',
            phone='1234567890',
            address='Address',
            status='pending'
        )
        with self.assertRaises(ValidationError):
            order_bad.full_clean()


class ReviewModelTest(TestCase):
    def setUp(self) -> None:
        """
        Создаёт пользователя, бренд, категорию и товар для тестирования отзывов.
        """
        self.user = User.objects.create_user(username='reviewer')
        self.brand = Brand.objects.create(name="PetTech")
        self.category = Category.objects.create(name="Игрушки", slug="toys")
        self.product = Product.objects.create(name="Умная игрушка", brand=self.brand, category=self.category, price=50, gender='U')

    def test_review_rating_validation(self) -> None:
        """
        Проверяет валидацию рейтинга отзыва (должен быть от 1 до 5).
        """
        review = Review(
            user=self.user,
            product=self.product,
            rating=5,
            text="Отличный гаджет!"
        )
        review.full_clean()

        review.rating = 0
        with self.assertRaises(ValidationError):
            review.full_clean()

        review.rating = 6
        with self.assertRaises(ValidationError):
            review.full_clean()

    def test_str(self) -> None:
        """
        Проверяет строковое представление объекта Review.
        """
        review = Review.objects.create(user=self.user, product=self.product, rating=4, text="Хорошо!")
        self.assertIn("reviewer", str(review))
        self.assertIn("Умная игрушка", str(review))
        self.assertIn("4★", str(review))