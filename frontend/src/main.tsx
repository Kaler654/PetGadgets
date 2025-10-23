/* eslint-disable no-unused-vars */
// src/main.tsx
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { useLayoutEffect} from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store';
import { useAppDispatch } from './store/hooks';
import { fetchUserProfile } from './store/userSlice';
import { fetchPolicy } from "./store/policySlice";
import { fetchCart} from "./store/cartSlice";
import { ToastProvider } from './components/toast/ToastProvider';

import Header from './components/header/Header';
import Footer from './components/footer/Footer';
import ProductList from './components/product_list/ProductList';
import MainBanner from './components/main_banner/MainBanner';
import UserProfile from './Pages/profile/UserProfile';
import ProductPage from './Pages/product_page/ProductPage';
import CartPage from './Pages/cart_page/CartPage';
import ProductsCatalog from './Pages/products_catalog/ProductsCatalog';
import UserOrders from './Pages/orders/UserOrders';
import CheckoutPage from './Pages/checkout_page/CheckoutPage';
import UserGallery from './Pages/UserGallery/UserGallery';
import AdminPanel from './Pages/AdminPanel/AdminPanel';
import AdminGalleryModeration from './Pages/AdminGalleryModeration/AdminGalleryModeration';

import './AppWithLoader.css';
function App() {
  const location = useLocation();
  const dispatch = useAppDispatch();

 useLayoutEffect(() => {
  const token = localStorage.getItem("token");
  if (token) dispatch(fetchUserProfile(token));
  dispatch(fetchPolicy());
  dispatch(fetchCart());
}, [dispatch]);

  return (
    <div className="app-wrapper">
      <Header />
      <main className="main-content">
       <Routes>
          <Route
            path="/"
            element={
              <div style={{ display: 'flex', justifyContent: 'center', flexDirection: 'column', alignItems: 'center' }}>
                <MainBanner />
                <ProductList />

              </div>
            }
          />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<UserOrders />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/catalog" element={<ProductsCatalog />} />
          <Route path="/gallery" element={<UserGallery />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/admin/gallery" element={<AdminGalleryModeration />} />
          
        </Routes>
      </main>
      <Footer />
    </div>
  );
}



createRoot(document.getElementById('root')!).render(
// <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </Provider>
  //</StrictMode>
);

