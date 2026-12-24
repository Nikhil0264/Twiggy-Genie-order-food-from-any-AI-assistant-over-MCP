
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import restaurantRouter from "./routes/restaurant.routes.ts";
import menuRoutes from "./routes/menu.routes.ts";
import cartRoutes from "./routes/cart.routes.ts";
import userRoutes from "./routes/user.routes.ts";
dotenv.config();

const app = express();

// ---------------- MIDDLEWARE ----------------

app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------------- ROUTES ----------------

app.use("/api/restaurants", restaurantRouter);
app.use("/api/restaurants", menuRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api", userRoutes);
// ---------------- ROOT ROUTE ----------------

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Twiggy Genie Backend is running!",
  });
});

// ---------------- HEALTH CHECK ----------------

app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "Twiggy Commerce API",
  });
});

// ---------------- SERVER ----------------

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Twiggy Backend running on port ${PORT}`);
});
