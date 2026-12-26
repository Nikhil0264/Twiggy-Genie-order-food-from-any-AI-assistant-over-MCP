
import "dotenv/config";

import express from "express";
import cors from "cors";

import restaurantRouter from "./routes/restaurant.routes.js";
import menuRoutes from "./routes/menu.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import userRoutes from "./routes/user.routes.js";
import orderRoutes from "./routes/order.routes.js";
import aiRoutes from "./routes/ai.routes.js";

import { startOrderSimulator } from "./services/orderSimulator.js";

const app = express();

// ---------------- ENVIRONMENT ----------------

const PORT = Number(process.env.PORT ?? 5000);

const FRONTEND_URL = process.env.FRONTEND_URL;

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid port number");
}

if (!FRONTEND_URL) {
  throw new Error("FRONTEND_URL is missing from backend environment");
}

// ---------------- MIDDLEWARE ----------------

app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ["GET", "POST", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// ---------------- ROUTES ----------------

app.use("/api/restaurants", restaurantRouter);
app.use("/api/restaurants", menuRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api", aiRoutes);

// ---------------- ROOT ROUTE ----------------

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Twiggy Genie Backend is running!",
  });
});

// ---------------- HEALTH CHECK ----------------

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "healthy",
    service: "Twiggy Commerce API",
  });
});

// ---------------- SERVER ----------------

const server = app.listen(PORT, () => {
  console.log(`Twiggy Backend running on port ${PORT}`);

  startOrderSimulator();
});

// ---------------- GRACEFUL SHUTDOWN ----------------

async function shutdown(signal: string) {
  console.log(`${signal} received. Shutting down backend...`);

  server.close(() => {
    console.log("HTTP server closed");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
