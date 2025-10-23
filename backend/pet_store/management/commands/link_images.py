from django.core.management.base import BaseCommand
from pet_store.models import Product, ProductImage

class Command(BaseCommand):
    help = 'Links images to products'

    def handle(self, *args, **options):
        self.stdout.write('Clearing old product images...')
        ProductImage.objects.all().delete()
        self.stdout.write('Linking new images to products...')

        image_mapping = {
            'Умная камера с удаленным доступом': 'products/smart-camera.png',
            'Умный дом с функцией подогрева': 'products/heated-house.png',
            'Умный ошейник с функцией подогрева': 'products/heated-collar.png',
        }

        for product_name, image_path in image_mapping.items():
            try:
                product = Product.objects.get(name=product_name)
                ProductImage.objects.get_or_create(product=product, image=image_path, defaults={'is_main': True})
                self.stdout.write(self.style.SUCCESS(f'Successfully linked image for {product_name}'))
            except Product.DoesNotExist:
                self.stdout.write(self.style.ERROR(f'Product "{product_name}" not found.'))

        self.stdout.write(self.style.SUCCESS('Finished linking images.'))