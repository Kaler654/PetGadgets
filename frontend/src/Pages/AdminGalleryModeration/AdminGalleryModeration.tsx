import React, { useEffect, useState } from "react";
import axios from "axios";
import "./AdminGalleryModeration.css";

interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface GalleryItem {
  id: number;
  image: string;
  user: string;
  product: number | null;
  bounding_box: BoundingBox | null;
  is_moderated: boolean;
  created_at: string;
}

const AdminGalleryModeration = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [selected, setSelected] = useState<GalleryItem | null>(null);
  const [box, setBox] = useState<BoundingBox | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  const fetchItems = async () => {
    try {
      const { data } = await axios.get<GalleryItem[]>(
        "http://localhost:8000/api/gallery/",
        { headers: { Authorization: `Token ${token}` } }
      );
      setItems(data.filter((item) => !item.is_moderated));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selected) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const startX = (e.clientX - rect.left) / rect.width;
    const startY = (e.clientY - rect.top) / rect.height;
    setBox({ x: startX, y: startY, w: 0, h: 0 });
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !box) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const currentX = (e.clientX - rect.left) / rect.width;
    const currentY = (e.clientY - rect.top) / rect.height;
    setBox({
      x: Math.min(box.x, currentX),
      y: Math.min(box.y, currentY),
      w: Math.abs(currentX - box.x),
      h: Math.abs(currentY - box.y),
    });
  };

  const handleMouseUp = () => setIsDrawing(false);

  useEffect(() => {
    setBox(selected?.bounding_box || null);
  }, [selected]);

  const handleSave = async () => {
    if (!selected || !box) return;
    setLoading(true);
    try {
      await axios.post(
        `http://localhost:8000/api/gallery/${selected.id}/moderate/`,
        { bounding_box: box },
        { headers: { Authorization: `Token ${token}` } }
      );
      setSelected(null);
      setBox(null);
      fetchItems();
    } catch {
      alert("Ошибка при сохранении");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-container">
      <h2>Модерация галереи</h2>
      {!selected ? (
        <div className="admin-grid">
          {items.length === 0 && <p>Нет необработанных фото</p>}
          {items.map((item) => (
            <div
              key={item.id}
              className="admin-card"
              onClick={() => setSelected(item)}
            >
              <img src={item.image} alt="" />
              <div className="admin-card-info">
                <p>@{item.user}</p>
                <p>Товар: {item.product || "не выбран"}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-editor">
          <button className="back-btn" onClick={() => setSelected(null)}>
            ← Назад
          </button>
          <div
            className="editor-image"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <img src={selected.image} alt="" draggable={false} />
            {box && (
              <div
                style={{
                  position: "absolute",
                  border: "2px solid red",
                  left: `${box.x * 100}%`,
                  top: `${box.y * 100}%`,
                  width: `${box.w * 100}%`,
                  height: `${box.h * 100}%`,
                  pointerEvents: "none",
                  boxSizing: "border-box",
                }}
              />
            )}
          </div>
          <button
            className="approve-btn"
            onClick={handleSave}
            disabled={loading || !box}
          >
            {loading ? "Сохраняем..." : "Одобрить"}
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminGalleryModeration;
