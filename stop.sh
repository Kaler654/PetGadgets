#!/bin/bash

# Цвета для вывода
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${YELLOW}=== Остановка серверов ===${NC}\n"

# Остановка Backend
if [ -f ".backend.pid" ]; then
    BACKEND_PID=$(cat .backend.pid)
    if ps -p $BACKEND_PID > /dev/null 2>&1; then
        kill $BACKEND_PID
        echo -e "${GREEN}✓ Backend остановлен (PID: $BACKEND_PID)${NC}"
    else
        echo -e "${YELLOW}Backend уже остановлен${NC}"
    fi
    rm .backend.pid
else
    echo -e "${YELLOW}Backend PID не найден${NC}"
fi

# Остановка Frontend
if [ -f ".frontend.pid" ]; then
    FRONTEND_PID=$(cat .frontend.pid)
    if ps -p $FRONTEND_PID > /dev/null 2>&1; then
        kill $FRONTEND_PID
        echo -e "${GREEN}✓ Frontend остановлен (PID: $FRONTEND_PID)${NC}"
    else
        echo -e "${YELLOW}Frontend уже остановлен${NC}"
    fi
    rm .frontend.pid
else
    echo -e "${YELLOW}Frontend PID не найден${NC}"
fi

# Дополнительно убиваем все процессы по портам (на случай если PID файлы потеряны)
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}Принудительная остановка процесса на порту 8000...${NC}"
    lsof -ti:8000 | xargs kill -9 2>/dev/null
fi

if lsof -Pi :5173 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}Принудительная остановка процесса на порту 5173...${NC}"
    lsof -ti:5173 | xargs kill -9 2>/dev/null
fi

echo -e "\n${GREEN}=== Серверы остановлены ===${NC}"