// HTTP-level tests for the Express API routes.
// Swiggy requests are mocked so tests are deterministic and never need the network.
process.env.ENVIRONMENT = "test";

const assert = require("node:assert/strict");
const http = require("node:http");
const { after, afterEach, before, test } = require("node:test");
const app = require("../app");

let server;
let baseUrl;
const originalFetch = global.fetch;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

afterEach(() => {
  global.fetch = originalFetch;
});

function request(path, { method = "GET", body } = {}) {
  return new Promise((resolve, reject) => {
    const headers = body === undefined ? {} : { "Content-Type": "application/json" };
    const req = http.request(
      new URL(path, baseUrl),
      { method, headers },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const rawBody = Buffer.concat(chunks).toString();
          let parsedBody = rawBody;
          try {
            parsedBody = rawBody ? JSON.parse(rawBody) : null;
          } catch {
            // Preserve non-JSON responses to make assertion failures easier to diagnose.
          }
          resolve({ status: res.statusCode, body: parsedBody, headers: res.headers });
        });
      },
    );

    req.on("error", reject);
    if (body !== undefined) req.write(JSON.stringify(body));
    req.end();
  });
}

function upstreamResponse(payload) {
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    json: async () => payload,
  };
}

function mockFetch(...responses) {
  const calls = [];

  global.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const nextResponse = responses.shift();

    if (nextResponse instanceof Error) throw nextResponse;
    if (!nextResponse) {
      throw new Error("Unexpected upstream fetch: no mock response was configured");
    }

    return nextResponse;
  };

  return calls;
}

// Geolocation is backed by the local geolocations.json file, not an upstream API.
test("GET /geolocation/autocomplete rejects a missing query", async () => {
  const response = await request("/geolocation/autocomplete");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: "q is required" });
});

test("GET /geolocation/autocomplete trims and normalizes the city prefix", async () => {
  const calls = mockFetch();
  const response = await request("/geolocation/autocomplete?q=%20BAN%20");

  assert.equal(response.status, 200);
  assert.ok(response.body.data.some((city) => city.city === "bangalore"));
  assert.equal(calls.length, 0);
});

test("GET /geolocation/autocomplete returns an empty list for an unknown prefix", async () => {
  const response = await request("/geolocation/autocomplete?q=not-a-real-city-prefix");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: [] });
});

test("GET /city/restaurants-near-me validates coordinates", async () => {
  const response = await request("/city/restaurants-near-me?lat=12.9");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: "lat and lng are required" });
});

test("GET /city/restaurants-near-me forwards coordinates and wraps upstream data", async () => {
  const payload = { cards: [{ id: "restaurants" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const response = await request("/city/restaurants-near-me?lat=12.9716&lng=77.5946");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.origin, "https://www.swiggy.com");
  assert.equal(url.pathname, "/dapi/restaurants/list/v5");
  assert.equal(url.searchParams.get("lat"), "12.9716");
  assert.equal(url.searchParams.get("lng"), "77.5946");
  assert.equal(url.searchParams.get("is-seo-homepage-enabled"), "true");
  assert.equal(url.searchParams.get("page_type"), "DESKTOP_WEB_LISTING");
  assert.equal(calls[0].options.headers.Accept, "application/json");
});

test("GET /collection rejects missing required parameters", async () => {
  const response = await request("/collection?lat=12.9&lng=77.5");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng and params are required!",
  });
});

test("GET /collection forwards sorting, collection parameters, and facets", async () => {
  const payload = { cards: [{ id: "collection" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const path =
    "/collection?lat=12.9&lng=77.5" +
    "&params=page_type%3DDESKTOP_WEB_LISTING" +
    "&sortKey=rating" +
    "&facet=%26facets%5Bcuisine%5D%5B0%5D%5Bvalue%5D=Pizza";
  const response = await request(path);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.searchParams.get("lat"), "12.9");
  assert.equal(url.searchParams.get("lng"), "77.5");
  assert.equal(url.searchParams.get("sortAttribute"), "rating");
  assert.equal(url.searchParams.get("page_type"), "DESKTOP_WEB_LISTING");
  assert.equal(url.searchParams.get("facets[cuisine][0][value]"), "Pizza");
});

test("GET /collection omits the sort attribute when no sort key is supplied", async () => {
  const calls = mockFetch(upstreamResponse({ cards: [] }));
  const response = await request(
    "/collection?lat=12.9&lng=77.5&params=page_type%3DDESKTOP_WEB_LISTING&facet=",
  );

  assert.equal(response.status, 200);
  assert.equal(new URL(calls[0].url).searchParams.has("sortAttribute"), false);
});

test("GET /menu validates its required parameters", async () => {
  const response = await request("/menu?lat=12.9&lng=77.5");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng and resId are required",
  });
});

test("GET /menu builds the expected upstream request", async () => {
  const payload = { menu: [{ id: "dish-1" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const response = await request("/menu?lat=12.9&lng=77.5&resId=873313");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/dapi/menu/pl");
  assert.equal(url.searchParams.get("page-type"), "REGULAR_MENU");
  assert.equal(url.searchParams.get("complete-menu"), "true");
  assert.equal(url.searchParams.get("lat"), "12.9");
  assert.equal(url.searchParams.get("lng"), "77.5");
  assert.equal(url.searchParams.get("restaurantId"), "873313");
  assert.equal(url.searchParams.get("submitAction"), "ENTER");
});

test("GET /pre-search-cuisines validates coordinates", async () => {
  const response = await request("/pre-search-cuisines?lat=12.9");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: "lat and lng are required" });
});

test("GET /pre-search-cuisines forwards coordinates and returns upstream data", async () => {
  const payload = { cuisines: [{ name: "Pizza" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const response = await request("/pre-search-cuisines?lat=12.9&lng=77.5");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/dapi/landing/PRE_SEARCH");
  assert.equal(url.searchParams.get("lat"), "12.9");
  assert.equal(url.searchParams.get("lng"), "77.5");
});

test("POST /reslist validates its JSON body", async () => {
  const response = await request("/reslist", {
    method: "POST",
    body: { lat: "12.9", lng: "77.5" },
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng and dataObj are required",
  });
});

test("POST /reslist forwards coordinates and the listing payload", async () => {
  const dataObj = { pageType: "CITY", filters: { cuisines: ["Pizza"] } };
  const payload = { restaurants: [{ id: "restaurant-1" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const response = await request("/reslist", {
    method: "POST",
    body: { lat: "12.9", lng: "77.5", dataObj },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/api/seo/getListing");
  assert.equal(url.searchParams.get("lat"), "12.9");
  assert.equal(url.searchParams.get("lng"), "77.5");
  assert.equal(url.searchParams.get("isDineoutCollection"), "false");
  assert.equal(calls[0].options.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].options.body), dataObj);
});

test("GET /search/suggest validates its required parameters", async () => {
  const response = await request("/search/suggest?lat=12.9&lng=77.5");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng and q are required",
  });
});

test("GET /search/suggest forwards the query and returns upstream data", async () => {
  const payload = { suggestions: [{ text: "pizza" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const response = await request("/search/suggest?lat=12.9&lng=77.5&q=pizza");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/dapi/restaurants/search/suggest");
  assert.equal(url.searchParams.get("lat"), "12.9");
  assert.equal(url.searchParams.get("lng"), "77.5");
  assert.equal(url.searchParams.get("str"), "pizza");
  assert.equal(url.searchParams.get("includeIMItem"), "true");
});

test("GET /search/results validates its required parameters", async () => {
  const response = await request("/search/results?lat=12.9&lng=77.5&q=pizza");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng, q, meta and displayLabel are required!",
  });
});

test("GET /search/results forwards metadata, tab, sorting, and facets", async () => {
  const payload = { results: [{ id: "result-1" }] };
  const calls = mockFetch(upstreamResponse(payload));
  const path =
    "/search/results?lat=12.9&lng=77.5&q=pizza&meta=restaurant-meta" +
    "&displayLabel=RESTAURANT&sortKey=rating" +
    "&facets=%26facets%5Bcuisine%5D%5B0%5D%5Bvalue%5D=Pizza";
  const response = await request(path);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: payload });
  assert.equal(calls.length, 1);

  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/dapi/restaurants/search/v3");
  assert.equal(url.searchParams.get("str"), "pizza");
  assert.equal(url.searchParams.get("metaData"), "restaurant-meta");
  assert.equal(url.searchParams.get("selectedPLTab"), "RESTAURANT");
  assert.equal(url.searchParams.get("sortKey"), "rating");
  assert.equal(url.searchParams.get("facets[cuisine][0][value]"), "Pizza");
});

test("GET /search/menu validates its required parameters", async () => {
  const response = await request("/search/menu?lat=12.9&lng=77.5");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng and q are required",
  });
});

test("GET /search/menu returns menu data after two upstream requests", async () => {
  const suggestionPayload = {
    data: { suggestions: [{ metadata: "restaurant-meta" }] },
  };
  const menuPayload = { restaurants: [{ id: "restaurant-1" }] };
  const calls = mockFetch(
    upstreamResponse(suggestionPayload),
    upstreamResponse(menuPayload),
  );
  const response = await request("/search/menu?lat=12.9&lng=77.5&q=pizza");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: menuPayload });
  assert.equal(calls.length, 2);

  const suggestionUrl = new URL(calls[0].url);
  assert.equal(suggestionUrl.pathname, "/dapi/restaurants/search/suggest");
  assert.equal(suggestionUrl.searchParams.get("str"), "pizza");

  const menuUrl = new URL(calls[1].url);
  assert.equal(menuUrl.pathname, "/dapi/restaurants/search/v3");
  assert.equal(menuUrl.searchParams.get("metaData"), "restaurant-meta");
  assert.equal(menuUrl.searchParams.get("selectedPLTab"), "DISH");
});

test("GET /search/menu reports when suggestions contain no restaurant metadata", async () => {
  const calls = mockFetch(
    upstreamResponse({ data: { suggestions: [{ text: "pizza" }] } }),
  );
  const response = await request("/search/menu?lat=12.9&lng=77.5&q=pizza");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "Restaurant menu is not available!",
  });
  assert.equal(calls.length, 1);
});
