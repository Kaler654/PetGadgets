# 🚀 Быстрый старт

## Автоматическая установка и запуск (рекомендуется)

### 1. Одной командой - установка и запуск:
```bash
./setup_and_run.sh && ./run.sh
```

### 2. Или поэтапно:

**Установка:**
```bash
./setup_and_run.sh
```

**Запуск серверов:**
```bash
./run.sh
```

**Остановка:**
```bash
./stop.sh
```

## Ручная установка

### 1. База данных PostgreSQL

```bash
# macOS - используйте текущего пользователя
psql postgres

# Linux
sudo -u postgres psql

# Windows
psql -U postgres
```

Выполните в psql:
```sql
CREATE USER django_db_admin WITH PASSWORD '12345';
CREATE DATABASE petgadgets_shop OWNER django_db_admin;
ALTER USER django_db_admin CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE petgadgets_shop TO django_db_admin;
\q
```

### 2. Backend (Django)

```bash
cd backend

# Создать виртуальное окружение
python3 -m venv venv
source venv/bin/activate

# Установить зависимости
pip install -r requirements.txt

# Применить миграции
python manage.py migrate

# Создать суперпользователя
python manage.py createsuperuser

# Запустить сервер
python manage.py runserver
```

### 3. Frontend (React + Vite)

Откройте новый терминал:

```bash
cd frontend

# Установить зависимости
npm install

# Запустить dev-сервер
npm run dev
```

## 📍 URLs

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **Admin панель**: http://localhost:8000/admin
- **API документация**: http://localhost:8000/api/

## 🔑 Первый запуск

1. Создайте суперпользователя: `python manage.py createsuperuser`
2. Войдите в админ-панель: http://localhost:8000/admin
3. Добавьте категории, бренды и товары
4. Откройте frontend: http://localhost:5173

## 🛠 Полезные команды

```bash
# Backend миграции
cd backend && source venv/bin/activate
python manage.py makemigrations
python manage.py migrate

# Frontend build
cd frontend
npm run build

# Линтинг
cd frontend
npm run lint
```

## ❓ Проблемы?

См. раздел **Troubleshooting** в [`README.md`](README.md)

---

Подробная документация: [`README.md`](README.md)