
import { Router } from "express";
import prisma from "../config/prisma.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const city =
      typeof req.query.city === "string"
        ? req.query.city.trim()
        : undefined;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    const restaurants = await prisma.restaurant.findMany({
      where: {
        ...(city && {
          city: {
            equals: city,
            mode: "insensitive",
          },
        }),

        ...(search && {
          OR: [
            {
              name: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              cuisine: {
                has: search,
              },
            },
          ],
        }),

        isOpen: true,
        isActive: true,
      },

      orderBy: {
        rating: "desc",
      },
    });
    const total = await prisma.restaurant.count();

const open = await prisma.restaurant.count({
  where: { isOpen: true },
});

const active = await prisma.restaurant.count({
  where: { isActive: true },
});

const openAndActive = await prisma.restaurant.count({
  where: {
    isOpen: true,
    isActive: true,
  },
});

console.log({
  total,
  open,
  active,
  openAndActive,
});
    res.status(200).json({
      success: true,
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    console.error("Restaurant search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch restaurants",
    });
  }
});

export default router;
