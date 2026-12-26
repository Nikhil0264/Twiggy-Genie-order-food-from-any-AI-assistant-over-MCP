
import { Router } from "express";
import prisma from "../config/prisma.js";

const router = Router();

// GET /api/restaurants/:restaurantId/menu
router.get("/:restaurantId/menu", async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        dishes: {
          orderBy: {
            rating: "desc",
          },
        },
      },
    });

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    return res.json({
      success: true,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        city: restaurant.city,
        isOpen: restaurant.isOpen,
      },
      count: restaurant.dishes.length,
      dishes: restaurant.dishes,
    });
  } catch (error) {
    console.error("Menu fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch restaurant menu",
    });
  }
});

export default router;
