#!/bin/bash

# Цвета для вывода
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}=== Запуск интернет-магазина гаджетов для питомцев ===${NC}\n"

# Проверка что setup был выполнен
if [ ! -d "backend/venv" ] || [ ! -d "frontend/node_modules" ]; then
    echo -e "${YELLOW}Необходимо сначала выполнить установку:${NC}"
    echo -e "  ./setup_and_run.sh"
    exit 1
fi

echo -e "${YELLOW}Запуск Backend (Django)...${NC}"
cd backend

# Проверка базы данных
venv/bin/python3 manage.py migrate --check > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo -e "${YELLOW}Применение миграций...${NC}"
    venv/bin/python3 manage.py migrate
fi

# Запуск backend в фоне
venv/bin/python3 manage.py runserver > backend.log 2>&1 &
BACKEND_PID=$!
echo -e "${GREEN}✓ Backend запущен (PID: $BACKEND_PID)${NC}"
echo -e "  URL: http://localhost:8000"
echo -e "  Admin: http://localhost:8000/admin"
echo -e "  Логи: backend/backend.log\n"

cd ..

echo -e "${YELLOW}Запуск Frontend (React + Vite)...${NC}"
cd frontend
npm run dev > frontend.log 2>&1 &
FRONTEND_PID=$!
echo -e "${GREEN}✓ Frontend запущен (PID: $FRONTEND_PID)${NC}"
echo -e "  URL: http://localhost:5173"
echo -e "  Логи: frontend/frontend.log\n"

cd ..

# Сохранение PID для остановки
echo $BACKEND_PID > .backend.pid
echo $FRONTEND_PID > .frontend.pid

echo -e "${GREEN}=== Проект запущен! ===${NC}\n"
echo -e "Для остановки выполните:"
echo -e "  ${GREEN}./stop.sh${NC}"
echo -e "\nИли вручную:"
echo -e "  kill $BACKEND_PID $FRONTEND_PID"

# Ожидание нажатия Ctrl+C
trap "echo -e '\n${YELLOW}Для остановки используйте ./stop.sh${NC}'; exit 0" INT
wait