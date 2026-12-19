import assert from "node:assert/strict";
import test from "node:test";
import {
  addItemToCart,
  clearCartState,
  removeItemFromCart,
  removeItemGroupFromCart,
} from "./cartOperations.js";

function createState() {
  return { cartData: {}, itemsCount: 0, totalPrice: 0 };
}

const dish = { id: "dish-1", name: "Burger", price: 500 };

test("adding a dish creates a restaurant bucket and updates totals", () => {
  const state = createState();

  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  assert.deepEqual(state.cartData["restaurant-1"][dish.id], {
    data: dish,
    num: 1,
  });
  assert.equal(state.itemsCount, 1);
  assert.equal(state.totalPrice, 500);
});

test("adding the same dish increments its quantity and totals", () => {
  const state = createState();
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  assert.equal(state.cartData["restaurant-1"][dish.id].num, 2);
  assert.equal(state.itemsCount, 2);
  assert.equal(state.totalPrice, 1000);
});

test("removing one item decrements quantity and totals", () => {
  const state = createState();
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  removeItemFromCart(state, { res: "restaurant-1", id: dish.id });

  assert.equal(state.cartData["restaurant-1"][dish.id].num, 1);
  assert.equal(state.itemsCount, 1);
  assert.equal(state.totalPrice, 500);
});

test("removing the last item removes the empty restaurant bucket", () => {
  const state = createState();
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  removeItemFromCart(state, { res: "restaurant-1", id: dish.id });

  assert.deepEqual(state.cartData, {});
  assert.equal(state.itemsCount, 0);
  assert.equal(state.totalPrice, 0);
});

test("remove-all removes the entire dish group and its totals", () => {
  const state = createState();
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  removeItemGroupFromCart(state, { res: "restaurant-1", id: dish.id });

  assert.deepEqual(state.cartData, {});
  assert.equal(state.itemsCount, 0);
  assert.equal(state.totalPrice, 0);
});

test("removing an item that is no longer in the cart is a no-op", () => {
  const state = createState();

  assert.doesNotThrow(() =>
    removeItemFromCart(state, { res: "missing-restaurant", id: "missing-dish" }),
  );
  assert.equal(state.itemsCount, 0);
  assert.equal(state.totalPrice, 0);
});

test("remove-all for a missing dish is a no-op", () => {
  const state = createState();

  assert.doesNotThrow(() =>
    removeItemGroupFromCart(state, { res: "missing-restaurant", id: "missing-dish" }),
  );
  assert.deepEqual(state.cartData, {});
  assert.equal(state.itemsCount, 0);
  assert.equal(state.totalPrice, 0);
});

test("clear-cart resets data and aggregates", () => {
  const state = createState();
  addItemToCart(state, { res: "restaurant-1", id: dish.id, data: dish });

  clearCartState(state);

  assert.deepEqual(state, { cartData: {}, itemsCount: 0, totalPrice: 0 });
});
