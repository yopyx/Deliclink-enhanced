import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import Cart from "../../src/components/Cart";
import { addItem } from "../../src/utils/redux/cartSlice";
import { addLocationGeometry } from "../../src/utils/redux/geoLocationsSlice";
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

const bangalore = {
  city: "bangalore",
  geometry: { lat: "12.9716", lng: "77.5946" },
};

describe("Cart", () => {
  it("shows the empty-cart action with the selected city coordinates", () => {
    const store = setupStore();
    store.dispatch(addLocationGeometry(bangalore));

    renderWithProviders(<Cart />, { store });

    expect(screen.getByRole("heading", { name: "Checkout" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add to Cart" })).toHaveAttribute(
      "href",
      "/city/bangalore?lat=12.9716&lng=77.5946",
    );
  });

  it("shows the checkout total and clears the cart", async () => {
    const user = userEvent.setup();
    const store = setupStore();
    store.dispatch(addLocationGeometry(bangalore));
    store.dispatch(addItem({ res: "restaurant-1", id: dish.id, data: dish }));

    renderWithProviders(<Cart />, { store });

    expect(screen.getByText("Checkout Total")).toBeInTheDocument();
    expect(screen.getAllByText("₹250").length).toBeGreaterThan(0);
    expect(store.getState().cart.itemsCount).toBe(1);

    await user.click(screen.getByRole("button", { name: "Clear Cart" }));

    expect(store.getState().cart).toEqual({
      cartData: {},
      itemsCount: 0,
      totalPrice: 0,
    });
    expect(screen.getByRole("link", { name: "Add to Cart" })).toBeInTheDocument();
  });
});
