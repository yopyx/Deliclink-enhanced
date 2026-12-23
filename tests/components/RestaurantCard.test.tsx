import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import RestaurantCard from "../../src/components/RestaurantCard";
import type { ResData } from "../../src/utils/types/fetchedData";
import { CDN_URL } from "../../src/utils/constants";
import { renderWithProviders } from "../utils/test-utils";

const restaurant = {
  info: {
    cloudinaryImageId: "restaurant-image",
    name: "Pizza Palace",
    cuisines: ["Italian", "Pizza"],
    avgRating: 4.5,
    costForTwo: "₹400 for two",
    sla: { slaString: "30 mins" },
  },
} as unknown as ResData;

describe("RestaurantCard", () => {
  it("renders the restaurant's key information", () => {
    renderWithProviders(<RestaurantCard resData={restaurant} />);

    expect(screen.getByRole("heading", { name: "Pizza Palace" })).toBeInTheDocument();
    expect(screen.getByText("Italian, Pizza")).toBeInTheDocument();
    expect(screen.getByText("★ 4.5")).toBeInTheDocument();
    expect(screen.getByText("30 mins")).toBeInTheDocument();
    expect(screen.getByText("₹400 for two")).toBeInTheDocument();
  });

  it("uses the fallback image when the restaurant image fails to load", () => {
    renderWithProviders(<RestaurantCard resData={restaurant} />);

    const image = screen.getByAltText("restaurant card");
    expect(image).toHaveAttribute("src", `${CDN_URL}restaurant-image`);

    fireEvent.error(image);

    expect(image).toHaveAttribute(
      "src",
      "/pngtree-dish-icon-cartoon-style-png-image_1854116.jpg",
    );
  });
});
