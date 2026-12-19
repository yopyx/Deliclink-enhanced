require("dotenv").config();
const express = require("express");
const app = express();
const cors = require("cors");

app.use(
  cors({
    origin: [process.env.FRONTEND_URL, "http://localhost:5173"],
  }),
);

app.use(express.json()); // Middleware to parse JSON request bodies
const searchRouter = require("./routes/search");
const cityDataRouter = require("./routes/cityData");
const geoRouter = require("./routes/geoLocation");
const preSearchRouter = require("./routes/pre-search-cuisines");
const collectionRouter = require("./routes/collection");
const menuDataRouter = require("./routes/menu");
const resListRouter = require("./routes/reslist");

app.use("/", geoRouter);
app.use("/", cityDataRouter);
app.use("/", searchRouter);
app.use("/", preSearchRouter);
app.use("/", collectionRouter);
app.use("/", menuDataRouter);
app.use("/", resListRouter);

app.use((err, req, res, next) => {
  const status =
    Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
      ? err.status
      : 500;

  res.status(status).json({
    message: err.message || "Internal server error",
    status,
  });
});

if (process.env.ENVIRONMENT == "development") {
  const port = 3001;
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}

module.exports = app;
