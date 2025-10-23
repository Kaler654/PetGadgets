from django.core.management.base import BaseCommand
from pet_store.models import Product, Brand, Category, Size, Stock, ProductImage

class Command(BaseCommand):
    help = 'Seeds the database with new products'

    def handle(self, *args, **options):
        self.stdout.write('Seeding product data...')

        # Create Brands
        ownat_brand, _ = Brand.objects.get_or_create(name='Ownat', defaults={'country': 'Spain'})
        smart_pet_brand, _ = Brand.objects.get_or_create(name='Smart Pet', defaults={'country': 'China'})

        # Create Categories
        camera_category, _ = Category.objects.get_or_create(name='Камеры', defaults={'slug': 'cameras'})
        home_category, _ = Category.objects.get_or_create(name='Домики', defaults={'slug': 'homes'})
        collar_category, _ = Category.objects.get_or_create(name='Ошейники', defaults={'slug': 'collars'})

        # Create Sizes
        s_size, _ = Size.objects.get_or_create(size='S')
        m_size, _ = Size.objects.get_or_create(size='M')
        l_size, _ = Size.objects.get_or_create(size='L')
        one_size, _ = Size.objects.get_or_create(size='One Size')

        # Create Products
        product1 = Product.objects.create(
            name='Умная камера с удаленным доступом',
            brand=smart_pet_brand,
            category=camera_category,
            price=4990.00,
            description='Следите за своим питомцем из любой точки мира.',
            gender='U',
            color='White'
        )
        Stock.objects.create(product=product1, size=one_size, quantity=50)

        product2 = Product.objects.create(
            name='Умный дом с функцией подогрева',
            brand=ownat_brand,
            category=home_category,
            price=12990.00,
            description='Комфортный и теплый дом для вашего питомца.',
            gender='U',
            color='Grey'
        )
        Stock.objects.create(product=product2, size=m_size, quantity=20)

        product3 = Product.objects.create(
            name='Умный ошейник с функцией подогрева',
            brand=ownat_brand,
            category=collar_category,
            price=7990.00,
            description='Согреет вашего питомца в холодную погоду.',
            gender='U',
            color='Black'
        )
        Stock.objects.create(product=product3, size=s_size, quantity=30)
        Stock.objects.create(product=product3, size=m_size, quantity=30)
        Stock.objects.create(product=product3, size=l_size, quantity=30)

        self.stdout.write(self.style.SUCCESS('Successfully seeded product data.'))