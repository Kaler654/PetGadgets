from __future__ import annotations

from django.contrib.auth.models import AbstractUser, Group, Permission
from django.db import models
from django.utils import timezone
from django.urls import reverse
from django.contrib.auth.models import Group as AuthGroup
from django.core.validators import MinValueValidator, MaxValueValidator
from typing import Optional
from django.core.exceptions import ValidationError

class ProductQuerySet(models.QuerySet):
    def available(self) -> ProductQuerySet:
        """Возвращает только товары, доступные на складе."""
        return self.filter(stock__quantity__gt=0)


class ProductManager(models.Manager):
    def get_queryset(self) -> ProductQuerySet:
        return ProductQuerySet(self.model, using=self._db)

    def available(self) -> ProductQuerySet:
        return self.get_queryset().available()


class CustomGroup(AuthGroup):
    class Meta:
        proxy = True
        app_label = 'pet_store'
        verbose_name = 'Права'
        verbose_name_plural = 'Права'


class User(AbstractUser):
    phone = models.CharField(max_length=12, blank=True, null=True, verbose_name="Телефон")
    address = models.TextField(blank=True, null=True, verbose_name="Адрес")
    date_joined = models.DateTimeField(default=timezone.now, verbose_name="Дата регистрации")
    groups = models.ManyToManyField(Group, related_name="pet_store_users", blank=True, verbose_name="Группы")
    user_permissions = models.ManyToManyField(Permission, related_name="pet_store_users_permissions", blank=True, verbose_name="Разрешения")

    class Meta:
        ordering = ['username']
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"

    def __str__(self) -> str:
        return self.username


    
class Category(models.Model):
    name = models.CharField(max_length=255, verbose_name="Название")
    slug = models.SlugField(unique=True, verbose_name="Слаг")

    class Meta:
        ordering = ['name']
        verbose_name = "Категория"
        verbose_name_plural = "Категории"

    def __str__(self) -> str:
        return self.name


class Brand(models.Model):
    name = models.CharField(max_length=255, verbose_name="Название")
    country = models.CharField(max_length=100, blank=True, null=True, verbose_name="Страна")

    class Meta:
        ordering = ['name']
        verbose_name = "Бренд"
        verbose_name_plural = "Бренды"

    def __str__(self) -> str:
        return self.name


class Product(models.Model):
    GENDER_CHOICES = [
        ('D', 'Для собак'),
        ('C', 'Для кошек'),
        ('U', 'Универсальный'),
    ]

    name = models.CharField(max_length=255, verbose_name="Название")
    brand = models.ForeignKey(Brand, on_delete=models.CASCADE, related_name='products', verbose_name="Бренд")
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='products', verbose_name="Категория")
    price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Цена")
    description = models.TextField(blank=True, null=True, verbose_name="Описание")
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES, default='U', verbose_name="Тип питомца")
    color = models.CharField(max_length=100, verbose_name="Цвет", blank=True, null=True)
    sizes = models.ManyToManyField('Size', through='Stock', related_name='products', verbose_name="Доступные размеры")
    created_at = models.DateTimeField(default=timezone.now, verbose_name="Дата создания")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Дата обновления")

    objects = ProductManager()

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Товар"
        verbose_name_plural = "Товары"

    def __str__(self) -> str:
        return self.name

    def get_absolute_url(self) -> str:
        return reverse('product-detail', args=[str(self.id)])


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='images', verbose_name="Товар")
    image = models.ImageField(upload_to='products/', verbose_name="Изображение")
    is_main = models.BooleanField(default=False, verbose_name="Основное изображение")

    class Meta:
        verbose_name = "Изображение товара"
        verbose_name_plural = "Изображения товаров"

    def __str__(self) -> str:
        return f"Изображение для {self.product.name}"


class Size(models.Model):
    size = models.CharField(max_length=50, verbose_name="Размер (например, S, M, L)")

    class Meta:
        verbose_name = "Размер"
        verbose_name_plural = "Размеры"

    def __str__(self) -> str:
        return self.size


class Stock(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='stock', verbose_name="Товар")
    size = models.ForeignKey(Size, on_delete=models.CASCADE, verbose_name="Размер")
    quantity = models.PositiveIntegerField(verbose_name="Количество")
    date_added = models.DateTimeField(default=timezone.now, verbose_name="Дата добавления")

    class Meta:
        ordering = ['-date_added']
        verbose_name = "Склад"
        verbose_name_plural = "Склад"

    def __str__(self) -> str:
        return f"{self.product.name} - {self.size.size} : {self.quantity} шт."


class Cart(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='cart', verbose_name="Пользователь")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, verbose_name="Товар")
    size = models.ForeignKey(Size, on_delete=models.CASCADE, verbose_name="Размер")
    quantity = models.PositiveIntegerField(verbose_name="Количество")
    added_at = models.DateTimeField(default=timezone.now, verbose_name="Дата добавления")

    class Meta:
        verbose_name = "Корзина"
        verbose_name_plural = "Корзины"

    def __str__(self) -> str:
        return f"Корзина пользователя {self.user.username}: {self.product.name} ({self.size.size}) x {self.quantity}"


class Order(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='orders', verbose_name="Пользователь")
    total_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Общая сумма")
    created_at = models.DateTimeField(default=timezone.now, verbose_name="Дата создания")
    full_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20)
    address = models.TextField()
    status = models.CharField(
        max_length=50,
        choices=[
            ('pending', 'Ожидание'),
            ('processing', 'В обработке'),
            ('shipped', 'Отправлен'),
            ('delivered', 'Доставлен'),
            ('cancelled', 'Отменён'),
        ],
        verbose_name="Статус"
    )

    products = models.ManyToManyField(
        'Product',
        through='OrderItem',
        through_fields=('order', 'product'),
        related_name='orders',
        verbose_name="Товары в заказе"
    )

    class Meta:
        verbose_name = "Заказ"
        verbose_name_plural = "Заказы"

    def clean(self):
        if self.total_price <= 0:
            raise ValidationError({'total_price': 'Общая сумма заказа должна быть больше нуля.'})

    def __str__(self) -> str:
        return f"Заказ #{self.id} от {self.created_at.date()} (Пользователь: {self.user.username})"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items', verbose_name="Заказ")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, verbose_name="Товар")
    size = models.ForeignKey(Size, on_delete=models.CASCADE, verbose_name="Размер")
    quantity = models.PositiveIntegerField(verbose_name="Количество")
    price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Цена на момент покупки")

    class Meta:
        verbose_name = "Элемент заказа"
        verbose_name_plural = "Элементы заказа"

    
    def __str__(self) -> str:
        return f"{self.product.name} ({self.size.size}) x {self.quantity}"


class Review(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews', verbose_name="Пользователь")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews', verbose_name="Товар")
    rating = models.PositiveIntegerField(
        validators=[
            MinValueValidator(1, message="Рейтинг не может быть меньше 1."),
            MaxValueValidator(5, message="Рейтинг не может быть больше 5.")
        ],
        verbose_name="Рейтинг"
    )
    text = models.TextField(verbose_name="Текст отзыва")
    created_at = models.DateTimeField(default=timezone.now, verbose_name="Дата создания")

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Отзыв"
        verbose_name_plural = "Отзывы"

    def __str__(self) -> str:
        return f"Отзыв от {self.user.username} на {self.product.name} — {self.rating}★"


class Payment(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='payments', verbose_name="Заказ")
    payment_method = models.CharField(
        max_length=50,
        choices=[('card', 'Кредитная карта'), ('paypal', 'PayPal'), ('crypto', 'Криптовалюта')],
        verbose_name="Метод оплаты"
    )
    status = models.CharField(
        max_length=50,
        choices=[('pending', 'Ожидание'), ('completed', 'Завершен'), ('failed', 'Неудача')],
        verbose_name="Статус платежа"
    )
    created_at = models.DateTimeField(default=timezone.now, verbose_name="Дата создания")

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Платеж"
        verbose_name_plural = "Платежи"

    def __str__(self) -> str:
        return f"Платеж #{self.id} для заказа #{self.order.id} — {self.get_payment_method_display()} ({self.get_status_display()})"


class MainBanner(models.Model):
    title = models.CharField(max_length=100, verbose_name="Заголовок", default='Лучшие гаджеты для ваших питомцев')
    image = models.ImageField(upload_to='main_image/', verbose_name="Изображение баннера")
    link = models.URLField(verbose_name="Ссылка при клике", default='/')
    is_active = models.BooleanField(default=True, verbose_name="Активен")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Дата создания")

    class Meta:
        verbose_name = "Главный баннер"
        verbose_name_plural = "Главные баннеры"

    def __str__(self) -> str:
        return self.title


class PrivacyPolicy(models.Model):
    title = models.CharField(max_length=100, default='Политика конфиденциальности', verbose_name="Название документа")
    file = models.FileField(upload_to='policies/', verbose_name="Файл политики (PDF)")
    uploaded_at = models.DateTimeField(auto_now_add=True, verbose_name="Дата загрузки")
    is_active = models.BooleanField(default=True, verbose_name="Текущая версия")

    class Meta:
        verbose_name = "Политика конфиденциальности"
        verbose_name_plural = "Политики конфиденциальности"

    def __str__(self) -> str:
        return f"{self.title} ({self.uploaded_at.date()})"
    
class GalleryImage(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    image = models.ImageField(upload_to="gallery/")
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    bounding_box = models.JSONField(null=True, blank=True)
    is_moderated = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.created_at}"

