import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { CartState } from "../types/slicesState";
import { DishInfo } from "../types/fetchedData";
import {
  addItemToCart,
  clearCartState,
  removeItemFromCart,
  removeItemGroupFromCart,
} from "./cartOperations.js";

type DishRef = { res: string; id: string };
const cartSlice = createSlice({
  name: "cart",
  initialState: {
    cartData: {},
    itemsCount: 0,
    totalPrice: 0,
  } as CartState,
  reducers: {
    addItem: (
      state: CartState,
      action: PayloadAction<DishRef & { data: DishInfo }>,
    ) => {
      addItemToCart(state, action.payload);
    },
    removeItem: (state: CartState, action: PayloadAction<DishRef>) => {
      removeItemFromCart(state, action.payload);
    },
    removeItemGroup: (state: CartState, action: PayloadAction<DishRef>) => {
      removeItemGroupFromCart(state, action.payload);
    },
    clearCart: (state: CartState) => {
      clearCartState(state);
    },
  },
});

export const { addItem, removeItem, removeItemGroup, clearCart } =
  cartSlice.actions;
export default cartSlice.reducer;
