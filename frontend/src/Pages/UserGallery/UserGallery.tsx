import React, { useEffect, useState, useRef } from "react";
import Masonry from "react-masonry-css";
import { useNavigate } from "react-router-dom";
import "./UserGallery.css";
import UploadForm from "../../components/UploadForm/UploadForm";

interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface GalleryItem {
  id: number;
  image: string;
  image_url: string;
  user: string;
  created_at: string;
  bounding_box: BoundingBox | null;
  product: number | null;
}


const UserGallery: React.FC = () => {
  const [images, setImages] = useState<GalleryItem[]>([]);
  const [selectedImage, setSelectedImage] = useState<GalleryItem | null>(null);
  const [activeBox, setActiveBox] = useState<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fetchImages = () => {
    fetch("http://localhost:8000/api/gallery/")
      .then((res) => res.json())
      .then(setImages)
      .catch(console.error);
  };

  useEffect(() => {
    fetchImages();
  }, []);

  // запрет скролла при модалке
  useEffect(() => {
    document.body.style.overflow = selectedImage ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedImage]);

  // закрытие по клику вне
  useEffect(() => {
    if (!selectedImage) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setSelectedImage(null);
        setActiveBox(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [selectedImage]);

  // закрытие по ESC
  useEffect(() => {
    if (!selectedImage) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedImage(null);
        setActiveBox(null);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [selectedImage]);

  const breakpointColumnsObj = { default: 3, 1100: 2, 700: 1 };

  const onBoxClick = (e: React.MouseEvent, productId: number) => {
    e.stopPropagation();
    navigate(`/products/${productId}`);
  };

  return (
    <div className="gallery-container">
      <h2>Галерея пользователей</h2>
      <UploadForm onUploadSuccess={fetchImages} />

      <Masonry
        breakpointCols={breakpointColumnsObj}
        className="my-masonry-grid"
        columnClassName="my-masonry-grid_column"
      >
        {images.map((item) => (
          <div
            key={item.id}
            className="gallery-item"
            onClick={() => setSelectedImage(item)}
          >
           <img src={item.image_url} alt="User Upload" />

            {activeBox === item.id && item.bounding_box && (
              <div
                onClick={item.product ? (e) => onBoxClick(e, item.product!) : undefined}
                style={{
                  position: "absolute",
                  border: "3px solid red",
                  left: `${item.bounding_box.x * 100}%`,
                  top: `${item.bounding_box.y * 100}%`,
                  width: `${item.bounding_box.w * 100}%`,
                  height: `${item.bounding_box.h * 100}%`,
                  backgroundColor: "rgba(255, 0, 0, 0.15)",
                  cursor: "pointer",
                }}
              />
            )}
            <div className="username">@{item.user}</div>
            
          </div>
        ))}
      </Masonry>

      {selectedImage && (
        <div className="modal-overlay">
          <div className="modal-content" ref={modalRef}>
            <button
              className="modal-close-btn"
              onClick={() => setSelectedImage(null)}
            >
              ×
            </button>
            <img src={selectedImage.image_url} alt="Zoom" />
            <p className="modal-caption">
              Загружено пользователем: @{selectedImage.user}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserGallery;
