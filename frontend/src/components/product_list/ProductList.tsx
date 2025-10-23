import { useEffect, useState } from 'react';
import axios from 'axios';
import ProductsCard from '../products_card/ProductsCard';
import './ProductList.css';
import type { Product } from '../../types/Product';

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/products/')
      .then(response => setProducts(response.data))
      .catch(error => console.error('Ошибка при получении товаров:', error));
  }, []);

  return (
   <div className="product-slider-wrapper">
  <h2 className='otstup'>Популярные товары</h2>
  <div className="product-slider">
    <div className="product-slide spacer" />
    {products.map(product => (
      <div className="product-slide" key={product.id}>
        <ProductsCard product={product} />
      </div>
    ))}
  </div>
</div>


  );
}
