import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import './ProductPage.css';
import type { Product, ProductImage } from '../../types/Product';
import { useAppDispatch } from '../../store/hooks';
import { addToCart } from '../../store/cartSlice';
import arrow_left from '../../assets/arrow_left.svg';
import arrow_right from '../../assets/arrow_right.svg';
import ReviewForm from '../../components/reviews/ReviewForm';
import ReviewList from '../../components/reviews/ReviewList';
import ProductEditModal from '../../components/product_edit_modal/ProductEditModal';
import { useToast } from '../../components/toast/ToastProvider';



export default function ProductPage() {
  const dispatch = useAppDispatch();
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [userId, setUserId] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
useEffect(() => {
  window.scrollTo(0, 0);
}, []);
  // Получаем профиль пользователя, чтобы понять, кто он и админ ли
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUserId(null);
      setIsAdmin(false);
      return;
    }
    axios.get('http://localhost:8000/api/profile/', {
      headers: { Authorization: `Token ${token}` }
    })
      .then(res => {
        setUserId(res.data.id);
        setIsAdmin(res.data.is_superuser);
      })
      .catch(() => {
        setUserId(null);
        setIsAdmin(false);
      });
  }, []);

  // Загружаем данные товара
  useEffect(() => {
    if (!productId) return;

    axios.get(`http://127.0.0.1:8000/api/products/${productId}/`)
      .then(response => {
        const data = response.data;

        const mainImg = data.images.find((img: ProductImage) => img.is_main);

        setProduct({ ...data });
        setCurrentImage(mainImg ? mainImg.image : data.images[0]?.image || null);
        setSelectedSizeId(null); // сбрасываем выбор размера при новой загрузке
      })
      .catch(err => console.error('Ошибка при получении товара:', err));
  }, [productId]);

  // Добавление в корзину
const handleAddToCart = () => {
  if (!selectedSizeId || !product) return;

  const selectedSizeObj = product.sizes.find(sizeObj => sizeObj.id === selectedSizeId);
  if (!selectedSizeObj) return;
  
  

  const itemForStore = {
    productId: product.id,
    sizeId: selectedSizeId,
    quantity: 1,
  };

  // Просто диспатчим thunk, он уже сделает запрос и обновит стор
  dispatch(addToCart(itemForStore))
    .unwrap()
    .then(() => showToast('Товар добавлен в корзину', 'success'))
   .catch(err => {
  let message = "Ошибка при добавлении в корзину";

  if (err?.response?.data) {
    const data = err.response.data;

    if (typeof data === 'string') {
      message = data;
    } else if (data.detail) {
      message = data.detail;
    } else if (data.non_field_errors?.length > 0) {
      message = data.non_field_errors.join(" ");
    } else {
      // Берем первое сообщение по ключу, если структура не соответствует
      const firstKey = Object.keys(data)[0];
      if (firstKey && Array.isArray(data[firstKey])) {
        message = data[firstKey].join(" ");
      }
    }
  }

  showToast(message, "error");
  console.error("🛑 Ошибка при добавлении в корзину:", err);
});

};


  // Переключение изображений
  const handleNextImage = () => {
    if (!product || !currentImage) return;

    const currentIndex = product.images.findIndex(img => img.image === currentImage);
    if (currentIndex === -1) return;

    const nextIndex = (currentIndex + 1) % product.images.length;
    setCurrentImage(product.images[nextIndex].image);
  };

  const handlePrevImage = () => {
    if (!product || !currentImage) return;

    const currentIndex = product.images.findIndex(img => img.image === currentImage);
    if (currentIndex === -1) return;

    const prevIndex = (currentIndex - 1 + product.images.length) % product.images.length;
    setCurrentImage(product.images[prevIndex].image);
  };

  if (!product) return <p>Загрузка...</p>;

  return (
    <div className="ProductPage">
      <div className="Main_container">
        <div className="ProductPage_slider">
          <div className="ProductPage_thumbnails-vertical">
            {product.images.slice(0, 3).map(img => (
              <img
                key={img.id}
                src={img.image}
                alt={`${product.name} thumbnail`}
                className={`ProductPage_thumbnail ${currentImage === img.image ? 'active' : ''}`}
                onClick={() => setCurrentImage(img.image)}
              />
            ))}
          </div>

          <div className="ProductPage_mainImageWrapper">
            <img
              src={currentImage!}
              alt={product.name}
              className="ProductPage_image"
            />
            <div className="ProductPage_arrow_wrapper left">
              <img src={arrow_left} alt="Previous" className="ProductPage_arrow" onClick={handlePrevImage} />
            </div>
            <div className="ProductPage_arrow_wrapper right">
              <img src={arrow_right} alt="Next" className="ProductPage_arrow" onClick={handleNextImage} />
            </div>
          </div>
        </div>

        <div className="ProductPage_info">
          <h2>{product.name}</h2>
          <p className="ProductPage_price">{product.price} ₽</p>

          <div className="ProductPage_sizes">
            <p>Размеры</p>
            <div className="product-sizes">
              {product.sizes.map(sizeObj => (
                <button
                  key={sizeObj.id}
                  className={`size-button ${selectedSizeId === sizeObj.id ? 'selected' : ''}`}
                  onClick={() => setSelectedSizeId(sizeObj.id)}
                >
                  {sizeObj.size}
                </button>
              ))}
            </div>
          </div>

          <button
            className="ProductPage_button"
            disabled={!selectedSizeId}
            onClick={handleAddToCart}
          >
            Добавить в корзину
          </button>

          {isAdmin && (
            <button className="ProductPage_adminButton" onClick={() => setIsEditModalOpen(true)}>
              Редактировать
            </button>
          )}
        </div>
      </div>

      <h3 className="description_header">Описание</h3>
      <p className="descripton_text">{product.description}</p>

      <h3 className="description_header">Отзывы</h3>
      {userId && (
        <ReviewForm
          productId={product.id}
          userId={userId}
          onReviewAdded={() => { /* можно добавить обновление отзывов */ }}
        />
      )}
      <ReviewList productId={product.id} />

      {isEditModalOpen && (
        <ProductEditModal
          productId={product.id}
          initialName={product.name}
          initialPrice={product.price}
          initialDescription={product.description}
          initialBrandId={product.brand.id}
          initialCategoryId={product.category.id}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={() => {
            axios.get(`http://127.0.0.1:8000/api/products/${productId}/`)
              .then(response => {
                const data = response.data;
                const mainImg = data.images.find((img: ProductImage) => img.is_main);
                setProduct({ ...data });
                setCurrentImage(mainImg ? mainImg.image : (data.images[0]?.image || null));
              })
              .catch(err => console.error('Ошибка при обновлении товара:', err));
          }}
        />
      )}
    </div>
  );
}
