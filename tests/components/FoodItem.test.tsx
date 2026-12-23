import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import FoodItem from "../../src/components/FoodItem";
import { addItem } from "../../src/utils/redux/cartSlice";
import type { DishInfo } from "../../src/utils/types/fetchedData";
import { renderWithProviders, setupStore } from "../utils/test-utils";

const dish = {
  id: "dish-1",
  name: "Paneer Tikka",
  category: "Starters",
  price: 25000,
  description: "Grilled paneer with spices",
  imageId: "paneer-image",
} as unknown as DishInfo;

describe("FoodItem", () => {
  it("adds a dish and updates its quantity and cart totals", async () => {
    const user = userEvent.setup();
    const store = setupStore();

    renderWithProviders(
      <FoodItem
        info={dish}
        checkout={false}
        storedItems={{}}
        resName="restaurant-1"
      />,
      { store },
    );

    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+" }));

    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(store.getState().cart.itemsCount).toBe(1);
    expect(store.getState().cart.totalPrice).toBe(25000);
    expect(store.getState().cart.cartData["restaurant-1"]["dish-1"].num).toBe(1);

    await user.click(screen.getByRole("button", { name: "+" }));

    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(store.getState().cart.itemsCount).toBe(2);
    expect(store.getState().cart.totalPrice).toBe(50000);
    expect(store.getState().cart.cartData["restaurant-1"]["dish-1"].num).toBe(2);
  });

  it("removes one quantity without removing the remaining dish", async () => {
    const user = userEvent.setup();
    const store = setupStore();

    store.dispatch(addItem({ res: "restaurant-1", id: dish.id, data: dish }));

    renderWithProviders(
      <FoodItem
        info={dish}
        checkout={false}
        storedItems={store.getState().cart.cartData}
        resName="restaurant-1"
      />,
      { store },
    );

    await user.click(screen.getByRole("button", { name: "+" }));
    await user.click(screen.getByRole("button", { name: "-" }));

    expect(store.getState().cart.itemsCount).toBe(1);
    expect(store.getState().cart.totalPrice).toBe(25000);
    expect(store.getState().cart.cartData["restaurant-1"]["dish-1"].num).toBe(1);
  });

  it("removes the whole dish group when the remove-all control is selected", async () => {
    const user = userEvent.setup();
    const store = setupStore();

    store.dispatch(addItem({ res: "restaurant-1", id: dish.id, data: dish }));
    store.dispatch(addItem({ res: "restaurant-1", id: dish.id, data: dish }));

    renderWithProviders(
      <FoodItem
        info={dish}
        checkout={false}
        storedItems={store.getState().cart.cartData}
        resName="restaurant-1"
      />,
      { store },
    );

    await user.click(screen.getByRole("button", { name: "X" }));

    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(store.getState().cart.itemsCount).toBe(0);
    expect(store.getState().cart.totalPrice).toBe(0);
    expect(store.getState().cart.cartData).toEqual({});
  });
});
