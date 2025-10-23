import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import "./UserOrders.css";

interface OrderItem {
  id: number;
  product?: { name: string; images?: { image: string; is_main: boolean }[] };
  size: string;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  created_at: string;
  total_price: number;
  status: string;
  items: OrderItem[];
  address?: string;
  phone?: string;
}

export default function UserOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [modalOrder, setModalOrder] = useState<Order | null>(null);

  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Маппинг статусов на русский
  const statusMap: Record<string, string> = {
    pending: "В обработке",
    delivered: "Доставлено",
    cancelled: "Отменён",
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    fetch("http://localhost:8000/api/orders/", {
      headers: { Authorization: `Token ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setOrders(data.orders || data);
        setTotalRevenue(data.total_revenue || 0);
        setLoading(false);
      })
      .catch(() => {
        setError("Ошибка при загрузке заказов");
        setLoading(false);
      });
  }, [navigate]);

  useEffect(() => {
    if (modalOrder) {
      dialogRef.current?.showModal();
    } else {
      dialogRef.current?.close();
    }
  }, [modalOrder]);

  const filteredOrders =
    filterStatus === "all" ? orders : orders.filter((o) => o.status === filterStatus);

  const handleCloseDialog = () => setModalOrder(null);

  if (loading) return <p className="user-orders__message">Загрузка заказов...</p>;
  if (error) return <p className="user-orders__message error">{error}</p>;

  return (
    <div className="user-orders">
      <h1 className="user-orders__title">Мои заказы</h1>

      <div className="user-orders__filter">
        <label>Фильтр по статусу: </label>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
  <option value="all">Все</option>
  {Object.entries(statusMap).map(([key, label]) => (
    <option key={key} value={key}>
      {label}
    </option>
  ))}
</select>

      </div>

      {filteredOrders.length === 0 ? (
        <p className="user-orders__message">У вас пока нет заказов.</p>
      ) : (
        <div className="orders-list">
          {filteredOrders.map((order) => (
            <motion.div
              key={order.id}
              className="order-card"
              onClick={() => setModalOrder(order)}
              whileHover={{ scale: 1.02, y: -3 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h3>Заказ #{order.id}</h3>
              <p>
                <strong>Дата:</strong> {new Date(order.created_at).toLocaleDateString()}
              </p>
              <p>
                <strong>Сумма:</strong> {order.total_price} ₽
              </p>
              <p>
  <strong>Статус:</strong> {statusMap[order.status as keyof typeof statusMap] || order.status}
</p>

              <p>
                <strong>Товаров:</strong> {order.items.length}
              </p>
            </motion.div>
          ))}
        </div>
      )}

      {totalRevenue > 0 && (
        <p className="revenue">Общая выручка: {totalRevenue} ₽</p>
      )}

      {/* Диалог заказа */}
      <dialog className="order-dialog" ref={dialogRef} onCancel={handleCloseDialog}>
        {modalOrder && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.3 }}
          >
            <button className="order-dialog__close" onClick={handleCloseDialog}>
              ×
            </button>
            <h2>Заказ #{modalOrder.id}</h2>
            <p>
              <strong>Дата:</strong> {new Date(modalOrder.created_at).toLocaleDateString()}
            </p>
            <p>
  <strong>Статус:</strong> {statusMap[modalOrder.status as keyof typeof statusMap] || modalOrder.status}
</p>

            {modalOrder.address && (
              <p>
                <strong>Адрес доставки:</strong> {modalOrder.address}
              </p>
            )}
            {modalOrder.phone && (
              <p>
                <strong>Телефон:</strong> {modalOrder.phone}
              </p>
            )}
            <ul className="order-items-list">
              {modalOrder.items.map((item) => {
                const mainImage =
                  item.product?.images?.find((img) => img.is_main) ||
                  item.product?.images?.[0];
                const imageUrl = mainImage ? mainImage.image : "/placeholder.jpg";

                return (
                  <li key={item.id} className="order-item">
                    <div className="order-item__left">
                      <img
                        src={imageUrl}
                        alt={item.product?.name || "Товар"}
                        className="order-item__image"
                      />
                    </div>
                    <div className="order-item__right">
                      <p className="order-item__name">
                        {item.product?.name || "Без названия"}
                      </p>
                      <p className="order-item__details">
                        Размер: <strong>{item.size}</strong> | Кол-во:{" "}
                        <strong>{item.quantity}</strong> | Цена:{" "}
                        <strong>{item.price} ₽</strong> | Итого:{" "}
                        <strong>{item.quantity * item.price} ₽</strong>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </dialog>
    </div>
  );
}
