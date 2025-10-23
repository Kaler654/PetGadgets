from django.core.management.base import BaseCommand
from pet_store.models import Product, Brand, Category, Size, Stock, ProductImage

class Command(BaseCommand):
    help = 'Clears all products and related data from the database'

    def handle(self, *args, **options):
        self.stdout.write('Clearing product data...')
        ProductImage.objects.all().delete()
        Stock.objects.all().delete()
        Product.objects.all().delete()
        Brand.objects.all().delete()
        Category.objects.all().delete()
        Size.objects.all().delete()
        self.stdout.write(self.style.SUCCESS('Successfully cleared all product data.'))