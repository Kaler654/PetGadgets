import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import "./UploadForm.css";

interface UploadFormProps {
  onUploadSuccess: () => void;
}

interface Product {
  id: number;
  name: string;
}

const UploadForm: React.FC<UploadFormProps> = ({ onUploadSuccess }) => {
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    if (query.length < 2) {
      setProducts([]);
      return;
    }
    const fetchProducts = async () => {
      try {
        const res = await axios.get(
          `http://localhost:8000/api/products/?search=${query}`
        );
        setProducts(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProducts();
  }, [query]);

  // закрываем дропдаун по клику вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setQuery(product.name);
    setDropdownOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImage(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) return;
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("image", image);

    if (selectedProduct) {
      formData.append("product", selectedProduct.id.toString());
    }

    setLoading(true);
    setError("");

    try {
      await axios.post("http://localhost:8000/api/gallery/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          ...(token ? { Authorization: `Token ${token}` } : {}),
        },
      });

      setImage(null);
      setSelectedProduct(null);
      setQuery("");
      setIsModalOpen(false);
      onUploadSuccess();
    } catch (err: any) {
      setError("Ошибка при загрузке изображения");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="upload-btn" onClick={() => setIsModalOpen(true)}>
        + Добавить фото
      </button>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            className="upload-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsModalOpen(false)}
          >
            <motion.div
              className="upload-modal"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()} // чтобы клик по форме не закрывал
            >
              <h3>Загрузить фото</h3>
              <form onSubmit={handleSubmit}>
                <div style={{ position: "relative" }}>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setSelectedProduct(null);
                      setDropdownOpen(true);
                    }}
                    placeholder="Поиск модели товара (не обязательно)"
                    autoComplete="off"
                  />
                  {dropdownOpen && products.length > 0 && (
                    <ul
                      className="autocomplete-dropdown"
                      ref={dropdownRef}
                      style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        right: 0,
                        background: "#fff",
                        border: "1px solid #ccc",
                        borderRadius: "6px",
                        zIndex: 1001,
                        maxHeight: "150px",
                        overflowY: "auto",
                      }}
                    >
                      {products.map((s) => (
                        <li
                          key={s.id}
                          onClick={() => handleSelectProduct(s)}
                          style={{ cursor: "pointer", padding: "5px 10px" }}
                        >
                          {s.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ marginTop: "10px" }}
                />

                <button
                  type="submit"
                  disabled={loading || !image}
                  style={{ marginTop: "10px" }}
                >
                  {loading ? "Загрузка..." : "Загрузить"}
                </button>

                {error && <p className="error-text">{error}</p>}
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default UploadForm;
