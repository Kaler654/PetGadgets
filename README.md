# Интернет-магазин гаджетов для питомцев

Веб-приложение для продажи гаджетов и аксессуаров для домашних питомцев.

## Технологии

**Backend:**
- Django 4.2.19
- Django REST Framework
- PostgreSQL
- Token Authentication

**Frontend:**
- React 19
- TypeScript
- Redux Toolkit
- Vite
- Axios

## Требования

- Python 3.9+
- Node.js 18+
- PostgreSQL 12+
- npm или yarn

## Установка и запуск

### 1. Установка PostgreSQL

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Скачайте установщик с https://www.postgresql.org/download/windows/

### 2. Создание базы данных

Подключитесь к PostgreSQL:

**macOS:**
```bash
# Подключитесь к PostgreSQL (используется текущий пользователь)
psql postgres

# Или если это не работает:
psql -U $(whoami) postgres
```

**Linux:**
```bash
sudo -u postgres psql
```

**Windows:**
```bash
psql -U postgres
```

Выполните следующие команды в psql:
```sql
-- Создаем пользователя, если не существует
CREATE USER django_db_admin WITH PASSWORD '12345';

-- Создаем базу данных
CREATE DATABASE petgadgets_shop OWNER django_db_admin;

-- Даем права пользователю
ALTER USER django_db_admin CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE petgadgets_shop TO django_db_admin;

-- Выход
\q
```

### 3. Настройка Backend

Перейдите в директорию backend:
```bash
cd backend
```

Создайте виртуальное окружение:
```bash
# macOS/Linux
python3 -m venv venv
source venv/bin/activate

# Windows
python -m venv venv
venv\Scripts\activate
```

Установите зависимости:
```bash
pip install -r requirements.txt
```

Обновите настройки базы данных в `backend/pet_store/settings.py`:
```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'petgadgets_shop',  # Новое название БД
        'USER': 'django_db_admin',
        'PASSWORD': '12345',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

Примените миграции:
```bash
python manage.py migrate
```

Создайте суперпользователя для админ-панели:
```bash
python manage.py createsuperuser
```

Загрузите начальные данные (опционально):
```bash
# Если есть фикстуры
python manage.py loaddata initial_data.json
```

Запустите сервер:
```bash
python manage.py runserver
```

Backend будет доступен по адресу: http://localhost:8000
Админ-панель: http://localhost:8000/admin

### 4. Настройка Frontend

Откройте новый терминал и перейдите в директорию frontend:
```bash
cd frontend
```

Установите зависимости:
```bash
npm install
```

Запустите dev-сервер:
```bash
npm run dev
```

Frontend будет доступен по адресу: http://localhost:5173

## Структура проекта

```
-pet-gadgets/
├── backend/
│   ├── pet_store/          # Основное Django приложение
│   │   ├── models.py          # Модели данных (товары, заказы, отзывы)
│   │   ├── serializers.py     # DRF сериализаторы
│   │   ├── views.py           # API endpoints
│   │   ├── urls.py            # Маршруты API
│   │   └── settings.py        # Настройки проекта
│   ├── users/                 # Приложение пользователей
│   ├── media/                 # Загруженные файлы
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/        # React компоненты
    │   ├── Pages/             # Страницы приложения
    │   ├── store/             # Redux store
    │   ├── types/             # TypeScript типы
    │   ├── utils/             # Утилиты
    │   └── api/               # API клиенты
    ├── public/
    └── package.json
```

## API Endpoints

### Аутентификация
- `POST /api/auth/register/` - Регистрация
- `POST /api/auth/login/` - Вход
- `POST /api/auth/logout/` - Выход

### Товары
- `GET /api/products/` - Список товаров
- `GET /api/products/{id}/` - Детали товара
- `GET /api/categories/` - Категории
- `GET /api/brands/` - Бренды
- `GET /api/filter-options/` - Опции фильтров

### Корзина
- `GET /api/cart/` - Корзина пользователя
- `POST /api/cart/` - Добавить в корзину
- `PATCH /api/cart/{id}/` - Обновить количество
- `DELETE /api/cart/{id}/` - Удалить из корзины

### Заказы
- `GET /api/orders/` - История заказов
- `POST /api/orders/` - Создать заказ
- `GET /api/orders/{id}/` - Детали заказа

### Отзывы
- `GET /api/reviews/` - Список отзывов
- `POST /api/reviews/` - Оставить отзыв
- `GET /api/recent-reviews/` - Недавние отзывы

## Типы товаров

Товары классифицируются по типу питомца:
- **Для собак** - гаджеты и аксессуары для собак
- **Для кошек** - гаджеты и аксессуары для кошек
- **Универсальный** - подходит для любых питомцев

## Полезные команды

### Backend
```bash
# Создать миграции
python manage.py makemigrations

# Применить миграции
python manage.py migrate

# Создать суперпользователя
python manage.py createsuperuser

# Запустить shell
python manage.py shell

# Собрать статику
python manage.py collectstatic
```

### Frontend
```bash
# Разработка
npm run dev

# Сборка для продакшна
npm run build

# Превью продакшн сборки
npm run preview

# Линтинг
npm run lint
```

## Разработка

### Backend
1. Активируйте виртуальное окружение
2. Внесите изменения
3. Создайте миграции при изменении моделей
4. Запустите тесты: `python manage.py test`

### Frontend
1. Создайте новый компонент в `src/components/`
2. Добавьте типы в `src/types/`
3. Обновите Redux store при необходимости
4. Следуйте ESLint правилам

## Troubleshooting

### Ошибка подключения к БД
```bash
# Проверьте статус PostgreSQL
# macOS
brew services list

# Linux
sudo systemctl status postgresql

# Проверьте настройки в settings.py
```

### Порт уже занят
```bash
# Backend - измените порт
python manage.py runserver 8001

# Frontend - измените в vite.config.ts или укажите порт
npm run dev -- --port 5174
```

### Проблемы с миграциями
```bash
# Откатите миграции
python manage.py migrate app_name zero

# Пересоздайте миграции
python manage.py makemigrations
python manage.py migrate
```

## Лицензия

MIT License

## Авторы

- Михайлов Е.В. (kaler654) - 231-323