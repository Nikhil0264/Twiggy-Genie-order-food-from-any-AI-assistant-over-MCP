import { Router } from "express";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import prisma from "../config/prisma.js";

const router = Router();

const profileSchema = z.object({
  diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]),
  allergens: z.array(z.string()),
  city: z.string().min(1),
  budget: z.number().positive(),
});

router.post("/token", async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid profile",
    });
  }

  const profile = parsed.data;
  const token = randomBytes(32).toString("hex");

  await prisma.user.create({
    data: {
      token,
      city: profile.city,
      diet: profile.diet.toUpperCase() as
        "VEG" | "JAIN" | "EGGETARIAN" | "NONVEG",
      allergens: profile.allergens,
      budget: profile.budget,
    },
  });

  return res.status(201).json({ token });
});

export default router;