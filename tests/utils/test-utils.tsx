import type { PropsWithChildren, ReactElement } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";

import cartReducer from "../../src/utils/redux/cartSlice";
import geoLocationReducer from "../../src/utils/redux/geoLocationsSlice";
import searchReducer from "../../src/utils/redux/searchSlice";

export function setupStore() {
  return configureStore({
    reducer: {
      cart: cartReducer,
      geoLocation: geoLocationReducer,
      search: searchReducer,
    },
  });
}

type TestStore = ReturnType<typeof setupStore>;

type ExtendedRenderOptions = Omit<RenderOptions, "wrapper"> & {
  store?: TestStore;
  route?: string;
};

export function renderWithProviders(
  ui: ReactElement,
  {
    store = setupStore(),
    route = "/",
    ...renderOptions
  }: ExtendedRenderOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
      },
    },
  });

  function Wrapper({ children }: PropsWithChildren) {
    return (
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  }

  return {
    store,
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}
