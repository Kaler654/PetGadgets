
import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";

import { useNavigate } from "react-router-dom";
import type { AppDispatch } from "../../store";
import {
  updateCartItem,
  removeCartItem,
  selectCartItems,
} from "../../store/cartSlice";
import type { Product } from "../../types/Product";
import './CartPage.css';
import trashIcon from "../../assets/trash-bin.png";
import { useToast } from "../../components/toast/ToastProvider";


export default function CartPage() {
  const dispatch: AppDispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const cartItems = useSelector(selectCartItems);
  const [productsData, setProductsData] = useState<Record<number, Product>>({});






  // Логируем cartItems только при их изменении
  useEffect(() => {

  }, [cartItems]);

  // Отдельный useEffect для уникальных productIds с логом
  useEffect(() => {
    const uniqueIds = [...new Set(
  cartItems
    .map(item => item.productId)
    .filter((id): id is number => id !== undefined)
)];



    if (uniqueIds.length === 0) {
      setProductsData({});
      return;
    }

    Promise.all(
      uniqueIds.map(id =>
        fetch(`http://localhost:8000/api/products/${id}/`)
          .then(res => {
            if (!res.ok) throw new Error(`Product ${id} not found`);
            return res.json();
          })
      )
    )
      .then(products => {
        const data: Record<number, Product> = {};
        products.forEach(product => {
          data[product.id] = product;
        });
        setProductsData(data);
      })
      .catch(err => {
        console.log(err)
        showToast("Ошибка при загрузке данных товаров", "error");
      });
  }, [cartItems]);

const updateQuantity = async (index: number, delta: number) => {
  const item = cartItems[index];
  const newQty = item.quantity + delta;
  if (newQty < 1) return;

  try {
    await dispatch(updateCartItem({ ...item, quantity: newQty })).unwrap();
  } catch (error: any) {
    showToast(
      typeof error === "string" ? error : "Ошибка при обновлении количества",
      "error"
    );
  }
};

const removeItem = async (index: number) => {
  const item = cartItems[index];
  try {
    await dispatch(removeCartItem(item)).unwrap();
  } catch (error: any) {
    showToast(
      typeof error === "string" ? error : "Ошибка при удалении из корзины",
      "error"
    );
  }
};


  const handleClick = (id: number) => {
    navigate(`/products/${id}`);
  };

  const totalPrice = cartItems.reduce((sum, item) => {
    const product = productsData[item.productId];
    return product ? sum + parseFloat(product.price) * item.quantity : sum;
  }, 0);

  return (
    <div className="cart-page">
      <h1>Корзина</h1>
      {cartItems.length === 0 ? (
        <p>Корзина пуста.</p>
      ) : (
        <>
          {cartItems.map((item, index) => {
            const product = productsData[item.productId];
            
            if (!product || !Array.isArray(product.images) || product.images.length === 0) {
              return <div key={`${item.productId}-${item.sizeId}`}>Данные о товаре загружаются...</div>;
            }

            const mainImage = product.images.find(img => img.is_main)?.image || "";

            return (
              <div
                key={`${item.productId}-${item.sizeId}`}
                className="cart-item"
                onClick={() => handleClick(product.id)}
              >
                <img src={mainImage} alt={product.name} className="cart-image" />
                <div className="cart-info name">{product.name}</div>
                <div className="cart-info size">{item.sizeId } EU</div>
                <div className="cart-info quantity">
                  <button onClick={(e) => { e.stopPropagation(); updateQuantity(index, -1); }}>-</button>
                  <span>{item.quantity}</span>
                  <button onClick={(e) => { e.stopPropagation(); updateQuantity(index, 1); }}>+</button>
                </div>
                <div className="cart-info price">{(parseFloat(product.price) * item.quantity).toFixed(2)} ₽</div>
                <div className="cart-info remove">
                  <button onClick={(e) => { e.stopPropagation(); removeItem(index); }}>
                    <img src={trashIcon} alt="Удалить" />
                  </button>
                </div>
              </div>
            );
          })}
          <div className="cart-footer">
            <div className="cart-total">Итого: {totalPrice.toFixed(2)} ₽</div>
            <button className="checkout-button" onClick={() => navigate('/checkout')}>
              Оформить заказ
            </button>
          </div>
        </>
      )}
    </div>
  );
}
