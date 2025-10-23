import type { Product } from './Product';
export interface Orders  {
  total_revenue?: number;
  orders: Order[];
};

export interface Order  {
  id: number;
  items: OrderItem[];
  total_price: string;
  created_at: string;
  full_name: string;
  phone: string;
  address: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | string;
  user: number;
  products: number[];
};

type OrderItem = {
  id: number;
  product: Product;
  size: string;
  quantity: number;
  price: string;
};







