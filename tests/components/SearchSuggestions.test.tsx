import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SearchSuggestions from "../../src/components/SearchSuggestions";
import getSearchSuggestions from "../../src/utils/functions/getSearchSuggestions";
import type { SearchSuggestions as SearchSuggestionsData, SuggestionCard } from "../../src/utils/types/fetchedData";
import { renderWithProviders } from "../utils/test-utils";

vi.mock("../../src/utils/functions/getSearchSuggestions", () => ({
  default: vi.fn(),
}));

const mockedGetSearchSuggestions = vi.mocked(getSearchSuggestions);

const restaurantSuggestion = {
  text: "Pizza Palace",
  highlightedText: "Pizza Palace",
  type: "RESTAURANT",
  metadata: "restaurant-meta",
  cloudinaryId: "pizza-image",
} as SuggestionCard;

const unsupportedSuggestion = {
  text: "Unsupported result",
  highlightedText: "Unsupported result",
  type: "OTHER",
  metadata: "other-meta",
  cloudinaryId: "other-image",
} as SuggestionCard;

describe("SearchSuggestions", () => {
  beforeEach(() => {
    mockedGetSearchSuggestions.mockResolvedValue({
      statusCode: 200,
      data: {
        query: "pizza",
        highlightPreText: "",
        highlightPostText: "",
        suggestions: [restaurantSuggestion, unsupportedSuggestion],
        userIntent: "RESTAURANT",
      },
      tid: "test-tid",
      sid: "test-sid",
      deviceId: "test-device",
      csrfToken: null,
    } as SearchSuggestionsData);
  });

  it("renders supported suggestion types and filters unsupported entries", async () => {
    renderWithProviders(
      <SearchSuggestions
        lat="12.9716"
        lng="77.5946"
        searchQuery="pizza"
        handleInputText={vi.fn()}
        updateSuggestionsView={vi.fn()}
      />,
      { route: "/search" },
    );

    expect(
      await screen.findByRole("link", { name: /Pizza Palace/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Unsupported result")).not.toBeInTheDocument();
  });

  it("stores the selected suggestion and updates the parent callbacks", async () => {
    const user = userEvent.setup();
    const handleInputText = vi.fn();
    const updateSuggestionsView = vi.fn();

    const { store } = renderWithProviders(
      <SearchSuggestions
        lat="12.9716"
        lng="77.5946"
        searchQuery="pizza"
        handleInputText={handleInputText}
        updateSuggestionsView={updateSuggestionsView}
      />,
      { route: "/search" },
    );

    await user.click(await screen.findByRole("link", { name: /Pizza Palace/ }));

    expect(store.getState().search.selectedSuggestion).toEqual({
      query: "Pizza Palace",
      meta: "restaurant-meta",
      type: "RESTAURANT",
    });
    expect(handleInputText).toHaveBeenCalledWith("Pizza Palace");
    expect(updateSuggestionsView).toHaveBeenCalledWith(false);
  });
});
