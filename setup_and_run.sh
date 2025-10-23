#!/bin/bash

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== Установка и запуск интернет-магазина гаджетов для питомцев ===${NC}\n"

# Функция для проверки установки программы
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo -e "${RED}Ошибка: $1 не установлен${NC}"
        exit 1
    fi
}

# Проверка зависимостей
echo -e "${YELLOW}Проверка зависимостей...${NC}"
check_command python3
check_command psql
check_command npm

echo -e "${GREEN}✓ Все зависимости установлены${NC}\n"

# Создание базы данных
echo -e "${YELLOW}Создание базы данных PostgreSQL...${NC}"

# Определяем пользователя PostgreSQL (для macOS обычно это текущий пользователь)
PGUSER=${PGUSER:-$(whoami)}

# Проверяем подключение к PostgreSQL
if ! psql -U "$PGUSER" -d postgres -c '\q' 2>/dev/null; then
    echo -e "${RED}Ошибка: Не удается подключиться к PostgreSQL${NC}"
    echo -e "${YELLOW}Убедитесь, что PostgreSQL запущен:${NC}"
    echo -e "  brew services start postgresql@14"
    echo -e "  или"
    echo -e "  pg_ctl -D /usr/local/var/postgres start"
    echo -e "\n${YELLOW}Попробуйте создать БД вручную:${NC}"
    echo -e "  psql postgres"
    echo -e "  затем выполните команды из README.md"
    exit 1
fi

# Создаем пользователя и базу данных
psql -U "$PGUSER" -d postgres <<EOF
-- Создаем пользователя, если не существует
DO \$\$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'django_db_admin') THEN
        CREATE USER django_db_admin WITH PASSWORD '12345';
    END IF;
END
\$\$;

-- Создаем базу данных, если не существует
SELECT 'CREATE DATABASE petgadgets_shop OWNER django_db_admin'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'petgadgets_shop')\gexec

-- Даем права
ALTER USER django_db_admin CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE petgadgets_shop TO django_db_admin;
EOF

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ База данных создана${NC}\n"
else
    echo -e "${RED}Ошибка при создании базы данных${NC}"
    exit 1
fi

# Backend
echo -e "${YELLOW}Настройка Backend...${NC}"
cd backend

# Создание виртуального окружения, если его нет
if [ ! -d "venv" ]; then
    echo "Создание виртуального окружения..."
    python3 -m venv venv
fi

# Активация виртуального окружения
source venv/bin/activate

# Установка зависимостей
echo "Установка Python зависимостей..."
pip install -r requirements.txt > /dev/null 2>&1

# Применение миграций
echo "Применение миграций..."
python manage.py migrate

echo -e "${GREEN}✓ Backend настроен${NC}\n"

# Frontend
echo -e "${YELLOW}Настройка Frontend...${NC}"
cd ../frontend

# Установка зависимостей, если node_modules не существует
if [ ! -d "node_modules" ]; then
    echo "Установка npm зависимостей..."
    npm install
else
    echo "node_modules уже существует"
fi

echo -e "${GREEN}✓ Frontend настроен${NC}\n"

# Возврат в корневую директорию
cd ..

echo -e "${GREEN}=== Установка завершена! ===${NC}\n"
echo -e "${YELLOW}Для запуска проекта выполните:${NC}"
echo -e "  ${GREEN}./run.sh${NC}"
echo -e "\nИли запустите вручную:"
echo -e "  Backend:  cd backend && source venv/bin/activate && python manage.py runserver"
echo -e "  Frontend: cd frontend && npm run dev"