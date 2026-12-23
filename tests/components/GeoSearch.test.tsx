import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import GeoSearch from "../../src/components/GeoSearch";
import getGeoSuggestions from "../../src/utils/functions/getGeoSuggestions";
import { addItem } from "../../src/utils/redux/cartSlice";
import { addLocationGeometry } from "../../src/utils/redux/geoLocationsSlice";
import type { GeoLocationData, DishInfo } from "../../src/utils/types/fetchedData";
import { renderWithProviders, setupStore } from "../utils/test-utils";

vi.mock("../../src/utils/functions/getGeoSuggestions", () => ({
  default: vi.fn(),
}));

const mockedGetGeoSuggestions = vi.mocked(getGeoSuggestions);

const bangalore = {
  city: "bangalore",
  geometry: { lat: "12.9716", lng: "77.5946" },
} as GeoLocationData;

const dish = {
  id: "dish-1",
  name: "Paneer Tikka",
  category: "Starters",
  price: 25000,
} as unknown as DishInfo;

function CurrentRoute() {
  const location = useLocation();
  return <output data-testid="current-route">{location.pathname + location.search}</output>;
}

describe("GeoSearch", () => {
  beforeEach(() => {
    mockedGetGeoSuggestions.mockResolvedValue([bangalore]);
  });

  it("updates location, navigates, and clears the cart when a different city is selected", async () => {
    const user = userEvent.setup();
    const store = setupStore();

    store.dispatch(
      addLocationGeometry({
        city: "chennai",
        geometry: { lat: "13.0827", lng: "80.2707" },
      }),
    );
    store.dispatch(addItem({ res: "chennai-restaurant", id: dish.id, data: dish }));

    renderWithProviders(
      <>
        <GeoSearch />
        <CurrentRoute />
      </>,
      { store },
    );

    const input = screen.getByPlaceholderText(
      "ex: MG Road 12, 560001 Bangalore, India",
    );
    await user.type(input, "ban");
    await user.click(await screen.findByText("bangalore"));

    await waitFor(() => {
      expect(screen.getByTestId("current-route")).toHaveTextContent(
        "/city/bangalore?lat=12.9716&lng=77.5946",
      );
    });

    expect(store.getState().geoLocation.currentLocation).toEqual(bangalore);
    expect(store.getState().cart).toEqual({
      cartData: {},
      itemsCount: 0,
      totalPrice: 0,
    });
  });

  it("preserves the cart when the selected city is already current", async () => {
    const user = userEvent.setup();
    const store = setupStore();

    store.dispatch(addLocationGeometry(bangalore));
    store.dispatch(addItem({ res: "restaurant-1", id: dish.id, data: dish }));

    renderWithProviders(<GeoSearch />, { store });

    await user.type(
      screen.getByPlaceholderText("ex: MG Road 12, 560001 Bangalore, India"),
      "ban",
    );
    await user.click(await screen.findByText("bangalore"));

    expect(store.getState().cart.itemsCount).toBe(1);
    expect(store.getState().cart.totalPrice).toBe(25000);
  });

  it("shows the empty-result state when no cities match", async () => {
    const user = userEvent.setup();
    mockedGetGeoSuggestions.mockResolvedValue([]);

    renderWithProviders(<GeoSearch />);

    await user.type(
      screen.getByPlaceholderText("ex: MG Road 12, 560001 Bangalore, India"),
      "unknown",
    );

    expect(await screen.findByText("No results")).toBeInTheDocument();
  });
});
