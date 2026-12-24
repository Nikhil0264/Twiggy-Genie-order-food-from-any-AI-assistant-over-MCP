
import { Request, Response, NextFunction } from "express";
import prisma from "../config/prisma.ts";

export interface AuthRequest extends Request {
  user?: {
    id: string;
    diet: string;
    allergens: string[];
    city: string;
    budget: number;
  };
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    console.log("Authorization header:", authHeader);
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Bearer token required",
      });
    }

    const token = authHeader.slice(7).trim();

console.log("Extracted token:", token);

const user = await prisma.user.findUnique({
  where: { token },
});

console.log("User found:", !!user);

if (!user) {
  return res.status(401).json({
    success: false,
    message: "Invalid token",
  });
}

    req.user = {
      id: user.id,
      diet: user.diet,
      allergens: user.allergens,
      city: user.city,
      budget: Number(user.budget),
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
}
