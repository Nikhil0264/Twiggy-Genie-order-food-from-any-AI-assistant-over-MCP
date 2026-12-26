
import { Router } from "express";
import { randomBytes } from "crypto";
import prisma from "../config/prisma.ts";
import { authenticate, AuthRequest } from "../middleware/auth.ts";

const router = Router();

const dietMap = {
  veg: "VEG",
  nonveg: "NONVEG",
  jain: "JAIN",
  eggetarian: "EGGETARIAN",
} as const;

// POST /api/eval/token
router.post("/eval/token", async (req, res) => {
  try {
    const {
  diet,
  allergens,
  city,
  budget = 500,
  address,
} = req.body;

    if (
      typeof diet !== "string" ||
      !(diet in dietMap) ||
      !Array.isArray(allergens) ||
      !allergens.every((item) => typeof item === "string") ||
      typeof city !== "string" ||
      !city.trim() || (address !== undefined &&
  (typeof address !== "string" || !address.trim())) ||
      typeof budget !== "number" ||
      !Number.isFinite(budget) ||
      budget <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user profile",
      });
    }

    const token = randomBytes(32).toString("hex");

const user = await prisma.user.create({
  data: {
    token,
    diet: dietMap[diet as keyof typeof dietMap],
    allergens,
    city: city.trim(),
    budget,
  },
});

return res.status(201).json({
  success: true,
  token: user.token,
});
  } catch (error) {
    console.error("Token creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create user token",
    });
  }
});

// GET /api/me
router.get("/me", authenticate, async (req: AuthRequest, res) => {
  return res.json({
    success: true,
    user: req.user,
  });
});

export default router;
