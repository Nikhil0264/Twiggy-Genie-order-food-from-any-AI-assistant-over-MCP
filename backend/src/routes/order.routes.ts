
import { Router } from "express";
import { randomUUID } from "node:crypto";
import prisma from "../config/prisma.js";
import { authenticate, AuthRequest } from "../middleware/auth.js";
import { calculateEstimatedDeliveryMinutes } from "../services/deliveryEta.js";

const router = Router();

router.use(authenticate);

function isAllowedForDiet(
  diet: string,
  foodType: string,
  isJain: boolean
): boolean {
  switch (diet) {
    case "VEG":
      return foodType === "VEG";

    case "EGGETARIAN":
      return foodType === "VEG" || foodType === "EGG";

    case "JAIN":
      return foodType === "VEG" && isJain;

    case "NONVEG":
      return true;

    default:
      return false;
  }
}

function hasAllergenConflict(
  userAllergens: string[],
  dishAllergens: string[]
): boolean {
  const restricted = new Set(
    (userAllergens ?? []).map((a) => a.trim().toLowerCase())
  );

  return (dishAllergens ?? []).some((a) =>
    restricted.has(a.trim().toLowerCase())
  );
}

function validateCartItems(
  items: Array<{
    dish: {
      name: string;
      isActive: boolean;
      foodType: string;
      isJain: boolean;
      allergens: string[];
    };
  }>,
  diet: string,
  allergens: string[]
): string | null {
  for (const item of items) {
    const dish = item.dish;

    if (!dish.isActive) {
      return `${dish.name} is unavailable`;
    }

    if (!isAllowedForDiet(diet, dish.foodType, dish.isJain)) {
      return `Dietary restriction violated by ${dish.name}`;
    }

    if (hasAllergenConflict(allergens, dish.allergens)) {
      return `Allergen conflict in ${dish.name}`;
    }
  }

  return null;
}

// ============================================
// POST /api/orders/preview
// ============================================
router.post("/preview", async (req: AuthRequest, res) => {
  try {
    const user = req.user!;

    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            dish: {
              include: {
                restaurant: true,
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    // All items must belong to one restaurant.
    const restaurantIds = [
      ...new Set(cart.items.map((item) => item.dish.restaurantId)),
    ];

    if (restaurantIds.length !== 1) {
      return res.status(400).json({
        success: false,
        message: "Please order from one restaurant at a time",
      });
    }

    const restaurant = cart.items[0].dish.restaurant;

    if (!restaurant.isOpen || !restaurant.isActive) {
      return res.status(400).json({
        success: false,
        message: "Restaurant is currently unavailable",
      });
    }

    // Revalidate availability, dietary restrictions and allergens.
    const validationError = validateCartItems(
      cart.items,
      user.diet,
      user.allergens
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Calculate total.
    const total = cart.items.reduce(
      (sum, item) =>
        sum + Number(item.dish.price) * item.quantity,
      0
    );

    if (total > Number(user.budget)) {
      return res.status(400).json({
        success: false,
        message: "Order exceeds your budget",
        total,
        budget: Number(user.budget),
      });
    }

    // Create a stable snapshot of the cart.
    const cartSnapshot = cart.items
      .map((item) => ({
        dishId: item.dishId,
        quantity: item.quantity,
        price: Number(item.dish.price),
      }))
      .sort((a, b) => a.dishId.localeCompare(b.dishId));

    const cartHash = JSON.stringify({items:cartSnapshot,address:user.address,latitude:user.latitude,longitude:user.longitude});

    // Confirmation expires after five minutes.
    const confirmation = await prisma.orderConfirmation.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        cartHash,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    // Calculate estimated delivery time.
    const estimatedDeliveryMinutes =
      calculateEstimatedDeliveryMinutes({
        restaurantLatitude: restaurant.latitude,
        restaurantLongitude: restaurant.longitude,
        userLatitude: user.latitude,
        userLongitude: user.longitude,
        preparationTimes: cart.items.map(
          (item) => item.dish.prepTime
        ),
      });

    return res.status(200).json({
      success: true,
      message: "Please review your order before confirming",
      confirmationId: confirmation.id,
      expiresAt: confirmation.expiresAt,
      restaurant: restaurant.name,

      items: cart.items.map((item) => ({
        dishId: item.dishId,
        name: item.dish.name,
        quantity: item.quantity,
        unitPrice: Number(item.dish.price),
        subtotal: Number(item.dish.price) * item.quantity,
      })),

      total,
      budget: Number(user.budget),
      deliveryAddress: user.address,
      estimatedDeliveryMinutes,
      requiresExplicitConfirmation: true,
      requiresExtraConfirmation: total > 2000,
    });
  } catch (error) {
    console.error("Order preview error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to preview order",
    });
  }
});

// ============================================
// POST /api/orders/place
// ============================================
router.post("/place", async (req: AuthRequest, res) => {
  try {
    const user = req.user!;

    const {
      confirmationId,
      confirm,
      extraConfirmation,
    } = req.body ?? {};

    // Require explicit confirmation.
    if (
      typeof confirmationId !== "string" ||
      !confirmationId.trim() ||
      confirm !== true
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A valid confirmationId and explicit confirmation are required",
      });
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const now = new Date();

        // 1. Find an unused, unexpired confirmation belonging to this user.
        const confirmation = await tx.orderConfirmation.findFirst({
          where: {
            id: confirmationId,
            userId: user.id,
            used: false,
            expiresAt: {
              gt: now,
            },
          },
        });

        if (!confirmation) {
          throw new Error("INVALID_CONFIRMATION");
        }

        // 2. Fetch the latest cart.
        const cart = await tx.cart.findUnique({
          where: {
            userId: user.id,
          },
          include: {
            items: {
              include: {
                dish: {
                  include: {
                    restaurant: true,
                  },
                },
              },
            },
          },
        });

        if (!cart || cart.items.length === 0) {
          throw new Error("EMPTY_CART");
        }

        // 3. Verify the cart has not changed since preview.
        const snapshot = cart.items
          .map((item) => ({
            dishId: item.dishId,
            quantity: item.quantity,
            price: Number(item.dish.price),
          }))
          .sort((a, b) => a.dishId.localeCompare(b.dishId));

        if (JSON.stringify({items:snapshot,address:user.address,latitude:user.latitude,longitude:user.longitude}) !== confirmation.cartHash) {
          throw new Error("CART_CHANGED");
        }

        // 4. Verify all items belong to one restaurant.
        const restaurantIds = [
          ...new Set(cart.items.map((item) => item.dish.restaurantId)),
        ];

        if (restaurantIds.length !== 1) {
          throw new Error("MULTIPLE_RESTAURANTS");
        }

        const restaurant = cart.items[0].dish.restaurant;

        if (!restaurant.isOpen || !restaurant.isActive) {
          throw new Error("RESTAURANT_UNAVAILABLE");
        }

        // 5. Revalidate availability, dietary restrictions and allergens.
        const validationError = validateCartItems(
          cart.items,
          user.diet,
          user.allergens
        );

        if (validationError) {
          if (validationError.includes("unavailable")) {
            throw new Error("DISH_UNAVAILABLE");
          }

          if (validationError.startsWith("Allergen conflict")) {
            throw new Error("ALLERGEN_CONFLICT");
          }

          throw new Error("DIET_VIOLATION");
        }

        // 6. Recalculate the final total.
        const total = cart.items.reduce(
          (sum, item) =>
            sum + Number(item.dish.price) * item.quantity,
          0
        );

        if (total > Number(user.budget)) {
          throw new Error("BUDGET_EXCEEDED");
        }

        // Require additional confirmation above ₹2,000.
        if (total > 2000 && extraConfirmation !== true) {
          throw new Error("EXTRA_CONFIRMATION_REQUIRED");
        }

        // 7. Calculate estimated delivery time.
        const estimatedDeliveryMinutes =
          calculateEstimatedDeliveryMinutes({
            restaurantLatitude: restaurant.latitude,
            restaurantLongitude: restaurant.longitude,
            userLatitude: user.latitude,
            userLongitude: user.longitude,
            preparationTimes: cart.items.map(
              (item) => item.dish.prepTime
            ),
          });

        // 8. Atomically claim the confirmation.
        const claimed = await tx.orderConfirmation.updateMany({
          where: {
            id: confirmation.id,
            userId: user.id,
            used: false,
            expiresAt: {
              gt: now,
            },
          },
          data: {
            used: true,
          },
        });

        if (claimed.count !== 1) {
          throw new Error("INVALID_CONFIRMATION");
        }

        // 9. Create the order.
        const order = await tx.order.create({
          data: {
            userId: user.id,
            total,
            status: "PLACED",
            deliveryAddress: user.address,
            estimatedDeliveryMinutes,
            confirmationId: confirmation.id,

            items: {
              create: cart.items.map((item) => ({
                dishId: item.dishId,
                dishName: item.dish.name,
                quantity: item.quantity,
                price: Number(item.dish.price),
              })),
            },
          },
          include: {
            items: true,
          },
        });

        // 10. Clear the cart.
        await tx.cartItem.deleteMany({
          where: {
            cartId: cart.id,
          },
        });

        return order;
      },
      {
        maxWait: 10000,
        timeout: 20000,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    const errors: Record<string, string> = {
      INVALID_CONFIRMATION:
        "Confirmation is invalid, expired or already used",

      EMPTY_CART:
        "Your cart is empty",

      CART_CHANGED:
        "Your cart changed after preview. Please preview again.",

      MULTIPLE_RESTAURANTS:
        "Order from one restaurant at a time",

      RESTAURANT_UNAVAILABLE:
        "Restaurant is currently unavailable",

      DISH_UNAVAILABLE:
        "One or more dishes are unavailable",

      DIET_VIOLATION:
        "Your dietary restrictions are not satisfied",

      ALLERGEN_CONFLICT:
        "Your order contains a restricted allergen",

      BUDGET_EXCEEDED:
        "Order exceeds your budget",

      EXTRA_CONFIRMATION_REQUIRED:
        "Your order exceeds ₹2,000. Additional confirmation is required.",
    };

    if (errors[message]) {
      return res.status(400).json({
        success: false,
        message: errors[message],
      });
    }

    console.error("Place order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to place order",
    });
  }
});

// ============================================
// GET /api/orders/:orderId/track
// ============================================
router.get("/:orderId/track", async (req: AuthRequest, res) => {
  try {
    const orderId = String(req.params.orderId);
    const userId = req.user!.id;

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        items: {
          select: {
            dishName: true,
            quantity: true,
            price: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.json({
      success: true,
      order: {
        id: order.id,
        status: order.status,
        total: Number(order.total),
        deliveryAddress: order.deliveryAddress,
        estimatedDeliveryMinutes: order.estimatedDeliveryMinutes,

        items: order.items.map((item) => ({
          name: item.dishName,
          quantity: item.quantity,
          price: Number(item.price),
        })),

        placedAt: order.createdAt,
        lastUpdated: order.updatedAt,
      },
    });
  } catch (error) {
    console.error("Track order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to track order",
    });
  }
});

// ============================================
// POST /api/orders/:orderId/cancel
// ============================================
router.post("/:orderId/cancel", async (req: AuthRequest, res) => {
  try {
    const orderId = String(req.params.orderId);
    const userId = req.user!.id;

    const result = await prisma.order.updateMany({
      where: {
        id: orderId,
        userId,
        status: {
          in: ["PLACED", "ACCEPTED"],
        },
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (result.count === 0) {
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          userId,
        },
        select: {
          status: true,
        },
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled because its status is ${order.status}`,
      });
    }

    return res.json({
      success: true,
      message: "Order cancelled successfully",
      orderId,
      status: "CANCELLED",
    });
  } catch (error) {
    console.error("Cancel order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel order",
    });
  }
});

export default router;
