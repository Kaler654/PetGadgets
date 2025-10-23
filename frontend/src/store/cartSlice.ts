import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { RootState } from ".";
import axios from "axios";
import type { CartItem } from "../types/CartItem";
import type { Cart } from "../types/Cart";
import { getCart, saveCart } from "../utils/cart";

// Преобразование сервера -> клиент
const mapServerToClient = (item: Cart): CartItem => ({
  id: item.id,
  productId: item.product,
  sizeId: item.size.id,
  quantity: item.quantity,
});

// Получаем корзину с сервера или локально
export const fetchCart = createAsyncThunk<CartItem[], void, { rejectValue: string }>(
  "cart/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const res = await axios.get<Cart[]>("http://localhost:8000/api/cart/", {
          headers: { Authorization: `Token ${token}` },
        });
        return res.data.map(mapServerToClient);
      } else {
        return getCart();
      }
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.detail || "Ошибка при загрузке корзины");
    }
  }
);

// Добавление товара
export const addToCart = createAsyncThunk<CartItem[], CartItem, { rejectValue: string }>(
  "cart/addToCart",
  async (cartItem, { rejectWithValue }) => {
    const token = localStorage.getItem("token");
    const toServerFormat = (item: CartItem) => ({
      product: item.productId,
      size_id: item.sizeId,
      quantity: item.quantity,
    });

    try {
      if (token) {
        // Добавляем товар
        await axios.post<Cart>("http://localhost:8000/api/cart/", toServerFormat(cartItem), {
          headers: { Authorization: `Token ${token}` },
        });
        // Получаем обновлённую корзину полностью
        const res = await axios.get<Cart[]>("http://localhost:8000/api/cart/", {
          headers: { Authorization: `Token ${token}` },
        });
        return res.data.map(mapServerToClient);
      } else {
        // Гость: локальная корзина
        const cart = getCart();
        const index = cart.findIndex(
          (item) => item.productId === cartItem.productId && item.sizeId === cartItem.sizeId
        );

        if (index >= 0) {
          cart[index].quantity += cartItem.quantity;
        } else {
          cart.push(cartItem);
        }

        saveCart(cart);
        return cart;
      }
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.detail || "Ошибка при добавлении в корзину");
    }
  }
);

// Обновление количества
export const updateCartItem = createAsyncThunk<CartItem[], CartItem, { rejectValue: string }>(
  "cart/updateCartItem",
  async (cartItem, { rejectWithValue }) => {
    const token = localStorage.getItem("token");

    try {
      if (token && cartItem.id !== undefined) {
        const res = await axios.patch<Cart>(
          `http://localhost:8000/api/cart/${cartItem.id}/`,
          { quantity: cartItem.quantity },
          { headers: { Authorization: `Token ${token}` } }
        );
        return [mapServerToClient(res.data)];
      } else {
        const cart = getCart();
        const index = cart.findIndex(
          (item) => item.productId === cartItem.productId && item.sizeId === cartItem.sizeId
        );
        if (index >= 0) {
          cart[index].quantity = cartItem.quantity;
          saveCart(cart);
        }
        return cart;
      }
    } catch (err: any) {
      const message =
        err.response?.data?.non_field_errors?.join(" ") ||
        err.response?.data?.detail ||
        "Ошибка при обновлении корзины";
      return rejectWithValue(message);
    }
  }
);

// Удаление товара
export const removeCartItem = createAsyncThunk<CartItem[], CartItem, { rejectValue: string }>(
  "cart/removeCartItem",
  async (cartItem, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");

      if (token && cartItem.id !== undefined) {
        await axios.delete(`http://localhost:8000/api/cart/${cartItem.id}/`, {
          headers: { Authorization: `Token ${token}` },
          data: {},
        });
        const res = await axios.get<Cart[]>("http://localhost:8000/api/cart/", {
          headers: { Authorization: `Token ${token}` },
        });
        return res.data.map(mapServerToClient);
      } else {
        const cart = getCart().filter(
          (item) => !(item.productId === cartItem.productId && item.sizeId === cartItem.sizeId)
        );
        saveCart(cart);
        return cart;
      }
    } catch (err: any) {
      return rejectWithValue("Ошибка при удалении из корзины");
    }
  }
);

interface CartState {
  items: CartItem[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error?: string | null;
}

const initialState: CartState = {
  items: [],
  status: "idle",
  error: null,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    clearCart: (state) => {
      state.items = [];
      saveCart([]);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
        saveCart(state.items);
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message || "Неизвестная ошибка";
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.error = null;
        state.items = action.payload; // <- теперь всегда полный массив
        saveCart(state.items);
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message || "Ошибка при добавлении";
      })
      .addCase(updateCartItem.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.error = null;
        action.payload.forEach((updatedItem) => {
          const index = state.items.findIndex(
            (item) =>
              item.id === updatedItem.id ||
              (item.productId === updatedItem.productId && item.sizeId === updatedItem.sizeId)
          );
          if (index >= 0) {
            state.items[index] = updatedItem;
          } else {
            state.items.push(updatedItem);
          }
        });
        saveCart(state.items);
      })
      .addCase(updateCartItem.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message || "Ошибка при обновлении";
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.error = null;
        state.items = action.payload;
        saveCart(state.items);
      })
      .addCase(removeCartItem.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Ошибка при удалении";
      });
  },
});

export const selectCartItems = (state: RootState) => state.cart.items;
export const selectCartCount = (state: RootState) =>
  state.cart.items.reduce((total, item) => total + item.quantity, 0);
export const selectCartError = (state: RootState) => state.cart.error;

export const { clearCart } = cartSlice.actions;
export default cartSlice.reducer;
