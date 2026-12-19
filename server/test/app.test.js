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
    const url = new URL(path, baseUrl);
    const req = http.request(
      url,
      {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const rawBody = Buffer.concat(chunks).toString();
          resolve({
            status: res.statusCode,
            body: rawBody ? JSON.parse(rawBody) : null,
          });
        });
      },
    );

    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

test("geolocation autocomplete returns matching city data", async () => {
  const response = await request("/geolocation/autocomplete?q=ban");

  assert.equal(response.status, 200);
  assert.ok(response.body.data.some((city) => city.city === "bangalore"));
});

test("search suggestions reject requests with missing query parameters", async () => {
  const response = await request("/search/suggest?lat=12.9&lng=77.5");

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: "lat, lng and q are required",
  });
});

test("search suggestions return the upstream payload", async () => {
  const upstreamPayload = { suggestions: [{ text: "pizza" }] };
  global.fetch = async () => ({
    ok: true,
    json: async () => upstreamPayload,
  });

  const response = await request(
    "/search/suggest?lat=12.9&lng=77.5&q=pizza",
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: upstreamPayload });
});

test("upstream failures preserve a failing HTTP status", async () => {
  global.fetch = async () => ({
    ok: false,
    status: 503,
    statusText: "Service Unavailable",
  });

  const response = await request(
    "/search/suggest?lat=12.9&lng=77.5&q=pizza",
  );

  assert.equal(response.status, 503);
  assert.deepEqual(response.body, {
    message: "Service Unavailable",
    status: 503,
  });
});
