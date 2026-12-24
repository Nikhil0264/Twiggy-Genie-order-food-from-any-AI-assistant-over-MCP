
import { Router } from "express";
import prisma from "../config/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();

// All cart routes require authentication
router.use(authenticate);

// POST /api/cart/add
router.post("/add", async (req: AuthRequest, res) => {
  try {
    const { dishId, quantity = 1 } = req.body;
    const user = req.user!;

    console.log("Cart request received:", {
  userId: user.id,
  dishId,
  quantity,
});
    if (
      typeof dishId !== "string" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid dishId and quantity are required",
      });
    }

    const dish = await prisma.dish.findUnique({
      where: { id: dishId },
      include: { restaurant: true },
    });
      console.log("Dish found:", dish);

    if (!dish || !dish.isActive) {
      return res.status(404).json({
        success: false,
        message: "Dish not found or unavailable",
      });
    }

    if (!dish.restaurant.isOpen || !dish.restaurant.isActive) {
      return res.status(400).json({
        success: false,
        message: "Restaurant is currently unavailable",
      });
    }

    // Dietary restrictions
    if (user.diet === "VEG" && !dish.isVeg) {
      return res.status(400).json({
        success: false,
        message: "This dish does not meet your vegetarian preference",
      });
    }

    if (user.diet === "JAIN" && (!dish.isVeg || !dish.isJain)) {
      return res.status(400).json({
        success: false,
        message: "This dish is not Jain-friendly",
      });
    }

    // Conservative handling until the schema distinguishes egg from meat
    if (user.diet === "EGGETARIAN" && !dish.isVeg) {
      return res.status(400).json({
        success: false,
        message: "This dish cannot be verified as eggetarian-safe",
      });
    }

    const restrictedAllergens = user.allergens.map((a) =>
      a.toLowerCase()
    );

    const dishAllergens = dish.allergens.map((a) =>
      a.toLowerCase()
    );

    const allergenConflict = dishAllergens.some((allergen) =>
      restrictedAllergens.includes(allergen)
    );

    if (allergenConflict) {
      return res.status(400).json({
        success: false,
        message: "This dish contains an allergen in your profile",
      });
    }

    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });


    console.log("Cart found/created:", cart);
    
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_dishId: {
          cartId: cart.id,
          dishId,
        },
      },
    });

    const newQuantity = (existingItem?.quantity ?? 0) + quantity;

    // Check the user's cart budget before adding
    const currentItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { dish: true },
    });

    const currentTotal = currentItems.reduce(
      (sum, item) => sum + Number(item.dish.price) * item.quantity,
      0
    );

    const newTotal =
      currentTotal + Number(dish.price) * quantity;

    if (newTotal > Number(user.budget)) {
      return res.status(400).json({
        success: false,
        message: "Adding this dish exceeds your budget",
        budget: Number(user.budget),
        cartTotal: currentTotal,
        attemptedTotal: newTotal,
      });
    }

    const item = await prisma.cartItem.upsert({
      where: {
        cartId_dishId: {
          cartId: cart.id,
          dishId,
        },
      },
      update: {
        quantity: newQuantity,
      },
      create: {
        cartId: cart.id,
        dishId,
        quantity,
      },
    });

    return res.json({
      success: true,
      message: "Dish added to cart",
      item,
      cartTotal: newTotal,
    });
  } catch (error) {
    console.error("Add to cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add dish to cart",
    });
  }
});

// GET /api/cart
router.get("/", async (req: AuthRequest, res) => {
  try {
    const user = req.user!;

    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            dish: {
              include: { restaurant: true },
            },
          },
        },
      },
    });

    if (!cart) {
      return res.json({
        success: true,
        items: [],
        total: 0,
      });
    }

    const total = cart.items.reduce(
      (sum, item) =>
        sum + Number(item.dish.price) * item.quantity,
      0
    );

    return res.json({
      success: true,
      cart,
      total,
    });
  } catch (error) {
    console.error("View cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch cart",
    });
  }
});

// DELETE /api/cart/item/:itemId
router.delete("/item/:itemId", async (req: AuthRequest, res) => {
  try {
    const user = req.user!;

    const item = await prisma.cartItem.findFirst({
      where: {
        id: req.params.itemId,
        cart: { userId: user.id },
      },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    await prisma.cartItem.delete({
      where: { id: item.id },
    });

    return res.json({
      success: true,
      message: "Item removed from cart",
    });
  } catch (error) {
    console.error("Remove cart item error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove cart item",
    });
  }
});

export default router;
