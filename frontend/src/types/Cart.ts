import type { Size } from "./Size";
export interface Cart {
  id: number;
  product: number;  //ID товара
  size: Size;
  quantity: number;
  user: number; // ID of the user
}