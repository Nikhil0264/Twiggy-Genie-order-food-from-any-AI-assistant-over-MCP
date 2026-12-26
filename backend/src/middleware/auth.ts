
import { Request, Response, NextFunction } from "express";
import prisma from "../config/prisma.js";

export interface AuthRequest extends Request {
  user?: {
    id: string;
    diet: string;
    allergens: string[];
    city: string;
    budget: number;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
  };
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Authorization header required",
      });
    }

    const parts = authHeader.trim().split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !== "bearer" ||
      !parts[1] ||
      parts[1].length > 512
    ) {
      return res.status(401).json({
        success: false,
        message: "A valid bearer token is required",
      });
    }

    const token = parts[1];

    const user = await prisma.user.findUnique({
      where: { token },
      select: {
        id: true,
        diet: true,
        allergens: true,
        city: true,
        budget: true,
        address: true,
        latitude: true,
        longitude: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    req.user = {
      id: user.id,
      diet: user.diet,
      allergens: user.allergens,
      city: user.city,
      budget: Number(user.budget),
      address: user.address,
      latitude: user.latitude,
      longitude: user.longitude,
    };

    return next();
  } catch (error) {
    console.error(
      "Authentication middleware error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
}
