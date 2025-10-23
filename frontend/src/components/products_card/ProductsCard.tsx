import "./ProductsCard.css";
import { useNavigate } from "react-router-dom";
import type { Product } from '../../types/Product';

interface Props {
  product: Product;
}
export default function ProductsCard({ product }: Props) {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/products/${product.id}`);
  };

  const mainImage = product.images.find(img => img.is_main)?.image
                  || product.images[0]?.image
                  || ''; // fallback

  return (
    <div className="Products_card" >
      <img src={mainImage} alt={product.name} className="Products_image" />
    
      <div className="Products_text">
        <h3 className="Products_name">{product.name}</h3>
        <h4 className="Products_price">{parseFloat(product.price).toLocaleString('ru-RU')} ₽</h4>
      </div>
      <button
        className="Products_button"
        onClick={(e) => {
          e.stopPropagation();
          handleClick();
        }}
      >
        Купить
      </button>
  
    </div>
  );
}
