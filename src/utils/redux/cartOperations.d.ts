import type { CartState } from "../types/slicesState";
import type { DishInfo } from "../types/fetchedData";

type DishRef = { res: string; id: string };

export function addItemToCart(
  state: CartState,
  payload: DishRef & { data: DishInfo },
): void;

export function removeItemFromCart(
  state: CartState,
  payload: DishRef,
): void;

export function removeItemGroupFromCart(
  state: CartState,
  payload: DishRef,
): void;

export function clearCartState(state: CartState): void;
