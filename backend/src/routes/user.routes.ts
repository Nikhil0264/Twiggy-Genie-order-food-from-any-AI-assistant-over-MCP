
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

// ============================================
// POST /api/eval/token
// ============================================
router.post("/eval/token", async (req, res) => {
  try {
    const {
      diet,
      allergens,
      city,
      budget = 500,
      address,
      latitude,
      longitude,
    } = req.body;

    if (
      !diet ||
      !(diet in dietMap) ||
      !Array.isArray(allergens) ||
      !allergens.every((item) => typeof item === "string") ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof budget !== "number" ||
      !Number.isFinite(budget) ||
      budget <= 0 ||
      (address !== undefined &&
        (typeof address !== "string" || !address.trim())) ||
      ((latitude === undefined) !== (longitude === undefined)) ||
      (latitude !== undefined &&
        (typeof latitude !== "number" ||
          !Number.isFinite(latitude) ||
          latitude < -90 ||
          latitude > 90)) ||
      (longitude !== undefined &&
        (typeof longitude !== "number" ||
          !Number.isFinite(longitude) ||
          longitude < -180 ||
          longitude > 180))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user profile details.",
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
        address: address?.trim() || null,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
      },
    });

    return res.status(201).json({
      success: true,
      token: user.token,
    });
  } catch (error) {
    console.error("Create user session error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create user session.",
    });
  }
});

// ============================================
// GET /api/me
// ============================================
router.get("/me", authenticate, async (req: AuthRequest, res) => {
  return res.json({
    success: true,
    user: req.user,
  });
});

export default router;
