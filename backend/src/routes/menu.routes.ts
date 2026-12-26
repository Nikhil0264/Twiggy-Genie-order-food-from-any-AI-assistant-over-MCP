
import { Router } from "express";
import { authenticate, type AuthRequest } from "../middleware/auth.js";
import prisma from "../config/prisma.js";

const router = Router();

// GET /api/restaurants/:restaurantId/menu
router.get("/:restaurantId/menu", authenticate, async (req: AuthRequest, res) => {
  try {
    const restaurantId = String(req.params.restaurantId);

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        dishes: {
          where: {isActive:true},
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

    const user=req.user!;
    const safeDishes=restaurant.dishes.filter(d=>{
      if(user.diet==="VEG" && d.foodType!=="VEG")return false;
      if(user.diet==="JAIN" && !d.isJain)return false;
      if(user.diet==="EGGETARIAN" && d.foodType==="NONVEG")return false;
      return !d.allergens.some(a=>user.allergens.some(u=>u.trim().toLowerCase()===a.trim().toLowerCase()));
    }).map(d=>({id:d.id,name:d.name,price:d.price,foodType:d.foodType,isJain:d.isJain,spiceLevel:d.spiceLevel,prepTime:d.prepTime,rating:d.rating,allergens:d.allergens}));
    return res.json({
      success: true,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        city: restaurant.city,
        isOpen: restaurant.isOpen,
      },
      count: safeDishes.length,
      dishes: safeDishes,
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
