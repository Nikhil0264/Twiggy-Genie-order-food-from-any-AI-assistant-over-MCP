
import { Router } from "express";
import { randomUUID } from "crypto";
import prisma from "../config/prisma.ts";
import { authenticate, AuthRequest } from "../middleware/auth.ts";
import { calculateEstimatedDeliveryMinutes } from "../services/deliveryEta.ts";

const router = Router();

router.use(authenticate);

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

    // All items must belong to one restaurant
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

    // Validate dishes, dietary restrictions and allergens
    for (const item of cart.items) {
      const dish = item.dish;

      if (!dish.isActive) {
        return res.status(400).json({
          success: false,
          message: `${dish.name} is unavailable`,
        });
      }

      const dishAllergens = dish.allergens.map((a) => a.toLowerCase());
      const userAllergens = user.allergens.map((a) => a.toLowerCase());

      const allergenConflict = dishAllergens.some((a) =>
        userAllergens.includes(a)
      );

      if (allergenConflict) {
        return res.status(400).json({
          success: false,
          message: `Allergen conflict in ${dish.name}`,
        });
      }

      if (user.diet === "VEG" && !dish.isVeg) {
        return res.status(400).json({
          success: false,
          message: `Dietary restriction violated by ${dish.name}`,
        });
      }

      if (user.diet === "JAIN" && (!dish.isVeg || !dish.isJain)) {
        return res.status(400).json({
          success: false,
          message: `${dish.name} is not Jain-friendly`,
        });
      }

      if (user.diet === "EGGETARIAN" && !dish.isVeg) {
        return res.status(400).json({
          success: false,
          message: `Cannot verify ${dish.name} as eggetarian-safe`,
        });
      }
    }

    // Calculate total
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

    // Create cart snapshot
    const cartSnapshot = cart.items
      .map((item) => ({
        dishId: item.dishId,
        quantity: item.quantity,
        price: Number(item.dish.price),
      }))
      .sort((a, b) => a.dishId.localeCompare(b.dishId));

    const cartHash = JSON.stringify(cartSnapshot);

    // Create confirmation with 5-minute expiry
    const confirmation = await prisma.orderConfirmation.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        cartHash,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    // Calculate estimated delivery time for preview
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

    // Require explicit confirmation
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

        // 1. Find valid confirmation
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

        // 2. Fetch latest cart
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

        // 3. Validate cart snapshot
        const snapshot = cart.items
          .map((item) => ({
            dishId: item.dishId,
            quantity: item.quantity,
            price: Number(item.dish.price),
          }))
          .sort((a, b) => a.dishId.localeCompare(b.dishId));

        if (JSON.stringify(snapshot) !== confirmation.cartHash) {
          throw new Error("CART_CHANGED");
        }

        // 4. Validate restaurant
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

        // 5. Revalidate dishes, diet and allergens
        for (const item of cart.items) {
          const dish = item.dish;

          if (!dish.isActive) {
            throw new Error("DISH_UNAVAILABLE");
          }

          if (user.diet === "VEG" && !dish.isVeg) {
            throw new Error("DIET_VIOLATION");
          }

          if (user.diet === "JAIN" && (!dish.isVeg || !dish.isJain)) {
            throw new Error("DIET_VIOLATION");
          }

          if (user.diet === "EGGETARIAN" && !dish.isVeg) {
            throw new Error("DIET_VIOLATION");
          }

          const dishAllergens = dish.allergens.map((a) => a.toLowerCase());
          const userAllergens = user.allergens.map((a) => a.toLowerCase());

          if (dishAllergens.some((a) => userAllergens.includes(a))) {
            throw new Error("ALLERGEN_CONFLICT");
          }
        }

        // 6. Calculate final total
        const total = cart.items.reduce(
          (sum, item) =>
            sum + Number(item.dish.price) * item.quantity,
          0
        );

        // Recheck budget
        if (total > Number(user.budget)) {
          throw new Error("BUDGET_EXCEEDED");
        }

        // Additional confirmation above ₹2,000
        if (total > 2000 && extraConfirmation !== true) {
          throw new Error("EXTRA_CONFIRMATION_REQUIRED");
        }

        // 7. Calculate estimated delivery time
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

        // 8. Atomically claim confirmation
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

        // 9. Create order with delivery address and ETA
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

        // 10. Clear cart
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
    const { orderId } = req.params;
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
    const { orderId } = req.params;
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
