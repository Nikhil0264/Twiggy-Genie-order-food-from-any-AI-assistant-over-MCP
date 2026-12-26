
import { Router, type Request, type Response, type NextFunction } from "express";
import { randomBytes } from "node:crypto";

import prisma from "../config/prisma.js";
import { authenticate, type AuthRequest } from "../middleware/auth.js";

const router = Router();

const dietMap = {
  veg: "VEG",
  nonveg: "NONVEG",
  jain: "JAIN",
  eggetarian: "EGGETARIAN",
} as const;

// Basic per-IP rate limit for public session creation.
// For production deployments with multiple backend instances,
// replace this with a shared Redis-backed rate limiter.
const SESSION_WINDOW_MS = 15 * 60 * 1000;
const MAX_SESSIONS_PER_WINDOW = 60;

const sessionRequests = new Map<
  string,
  { count: number; resetAt: number }
>();

function limitSessionCreation(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const now = Date.now();

  // Remove expired entries to prevent unbounded growth.
  for (const [ip, entry] of sessionRequests) {
    if (entry.resetAt <= now) {
      sessionRequests.delete(ip);
    }
  }

  const ip = req.ip || "unknown";
  const current = sessionRequests.get(ip);

  if (!current || current.resetAt <= now) {
    sessionRequests.set(ip, {
      count: 1,
      resetAt: now + SESSION_WINDOW_MS,
    });

    return next();
  }

  if (current.count >= MAX_SESSIONS_PER_WINDOW) {
    res.setHeader(
      "Retry-After",
      Math.ceil((current.resetAt - now) / 1000)
    );

    return res.status(429).json({
      success: false,
      message: "Too many session requests. Please try again later.",
    });
  }

  current.count += 1;
  return next();
}

// POST /api/eval/token
router.post("/eval/token", limitSessionCreation, async (req, res) => {
  try {
    const {
      diet,
      allergens,
      city,
      budget = 500,
      address,
      latitude,
      longitude,
    } = req.body ?? {};

    const validDiet =
      typeof diet === "string" &&
      Object.prototype.hasOwnProperty.call(dietMap, diet);

    const validAllergens =
      Array.isArray(allergens) &&
      allergens.length <= 30 &&
      allergens.every(
        (item: unknown) =>
          typeof item === "string" &&
          item.trim().length > 0 &&
          item.trim().length <= 50
      );

    const validCity =
      typeof city === "string" &&
      city.trim().length > 0 &&
      city.trim().length <= 100;

    const validBudget =
      typeof budget === "number" &&
      Number.isFinite(budget) &&
      budget > 0 &&
      budget <= 1000000;

    const validAddress =
      address === undefined ||
      (typeof address === "string" &&
        address.trim().length > 0 &&
        address.trim().length <= 500);

    const coordinatesProvided =
      latitude !== undefined || longitude !== undefined;

    const validCoordinates =
      !coordinatesProvided ||
      (
        typeof latitude === "number" &&
        Number.isFinite(latitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        typeof longitude === "number" &&
        Number.isFinite(longitude) &&
        longitude >= -180 &&
        longitude <= 180
      );

    if (
      !validDiet ||
      !validAllergens ||
      !validCity ||
      !validBudget ||
      !validAddress ||
      !validCoordinates
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user profile details.",
      });
    }

    const normalizedAllergens = [
      ...new Set(
        allergens.map((item: string) => item.trim().toLowerCase())
      ),
    ];

    const token = randomBytes(32).toString("hex");

    const user = await prisma.user.create({
      data: {
        token,
        diet: dietMap[diet as keyof typeof dietMap],
        allergens: normalizedAllergens,
        city: city.trim(),
        budget,
        address: address?.trim() || null,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
      },
      select: {
        token: true,
      },
    });

    return res.status(201).json({
      success: true,
      token: user.token,
    });
  } catch (error) {
    console.error(
      "Create user session error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return res.status(500).json({
      success: false,
      message: "Unable to create user session.",
    });
  }
});

// GET /api/me
router.get("/me", authenticate, async (req: AuthRequest, res: Response) => {
  return res.json({
    success: true,
    user: req.user,
  });
});

export default router;
