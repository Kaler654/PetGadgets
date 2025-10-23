from django.db import migrations

class Migration(migrations.Migration):

    dependencies = [
        ('pet_store', '0002_alter_product_gender_alter_size_size'),
    ]

    operations = [
        migrations.RunSQL(
            "ALTER TABLE pet_store_size ALTER COLUMN size TYPE VARCHAR(50);",
            "ALTER TABLE pet_store_size ALTER COLUMN size TYPE NUMERIC USING (size::numeric);"
        ),
    ]