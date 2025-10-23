import  type { Brand } from './Brand';
import type { Category } from './Category';
import type { Size } from './Size';

export interface ProductImage {
  id: number;
  image: string;
  is_main: boolean;
}

export interface Product {
  id: number;
  avg_rating: number | null;
  name: string;
  price:  string;
  description: string;
  gender: 'D' | 'C' | 'U';
  color: string;
  brand: Brand;
  sold_count: number | null;
  category: Category;
  sizes: Size[];
  images: ProductImage[]; 
}