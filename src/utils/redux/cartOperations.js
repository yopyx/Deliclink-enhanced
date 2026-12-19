export function addItemToCart(state, { res, id, data }) {
  if (state.cartData[res]?.[id]) {
    state.cartData[res][id].num += 1;
  } else {
    state.cartData[res] ??= {};
    state.cartData[res][id] = { data, num: 1 };
  }

  state.itemsCount += 1;
  state.totalPrice += data.price;
}

export function removeItemFromCart(state, { res, id }) {
  const restaurantCart = state.cartData[res];
  const dish = restaurantCart?.[id];

  // A stale or repeated remove action should not corrupt cart totals.
  if (!dish) return;

  if (dish.num > 1) {
    dish.num -= 1;
  } else {
    delete restaurantCart[id];

    if (Object.keys(restaurantCart).length === 0) {
      delete state.cartData[res];
    }
  }

  state.itemsCount -= 1;
  state.totalPrice -= dish.data.price;
}

export function removeItemGroupFromCart(state, { res, id }) {
  const restaurantCart = state.cartData[res];
  const dish = restaurantCart?.[id];

  // Ignore stale remove-all actions instead of dereferencing a missing bucket.
  if (!dish) return;

  delete restaurantCart[id];

  if (Object.keys(restaurantCart).length === 0) {
    delete state.cartData[res];
  }

  state.itemsCount -= dish.num;
  state.totalPrice -= dish.num * dish.data.price;
}

export function clearCartState(state) {
  state.cartData = {};
  state.itemsCount = 0;
  state.totalPrice = 0;
}
