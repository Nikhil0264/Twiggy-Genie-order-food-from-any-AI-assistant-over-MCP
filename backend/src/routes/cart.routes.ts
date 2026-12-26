
import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, AuthRequest } from "../middleware/auth.js";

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
    userAllergens.map((allergen) => allergen.trim().toLowerCase())
  );

  return dishAllergens.some((allergen) =>
    restricted.has(allergen.trim().toLowerCase())
  );
}

// POST /api/cart/add
router.post("/add", async (req: AuthRequest, res) => {
  try {
    const { dishId, quantity = 1 } = req.body;
    const user = req.user!;

    if (
      typeof dishId !== "string" ||
      !dishId.trim() ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 99
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid dishId and quantity between 1 and 99 are required",
      });
    }

    const dish = await prisma.dish.findUnique({
      where: { id: dishId },
      include: { restaurant: true },
    });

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

    // Enforce the user's dietary preference.
    if (
      !isAllowedForDiet(
        user.diet,
        dish.foodType,
        dish.isJain
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "This dish does not meet your dietary preference",
      });
    }

    // Enforce allergen restrictions.
    if (
      hasAllergenConflict(
        user.allergens ?? [],
        dish.allergens ?? []
      )
    ) {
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

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_dishId: {
          cartId: cart.id,
          dishId,
        },
      },
    });

    const newQuantity = (existingItem?.quantity ?? 0) + quantity;

    if (newQuantity > 99) {
      return res.status(400).json({
        success: false,
        message: "Maximum quantity for a dish is 99",
      });
    }

    // Calculate the current cart total.
    const currentItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { dish: true },
    });

    if(currentItems.some(i=>i.dish.restaurantId!==dish.restaurantId))return res.status(409).json({success:false,message:"Clear the cart before ordering from another restaurant"});
    const currentTotal = currentItems.reduce(
      (sum, item) =>
        sum + Number(item.dish.price) * item.quantity,
      0
    );

    // Calculate the total after adding this quantity.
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
        id: String(req.params.itemId),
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

router.patch("/item/:itemId", async (req:AuthRequest,res)=>{
 const quantity=req.body?.quantity;
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99)return res.status(400).json({message:"Quantity must be 1–99"});
 const item=await prisma.cartItem.findFirst({where:{id:String(req.params.itemId),cart:{userId:req.user!.id}},include:{cart:{include:{items:{include:{dish:true}}}}}});
 if(!item)return res.status(404).json({message:"Cart item not found"});
 const total=item.cart.items.reduce((sum,i)=>sum+Number(i.dish.price)*(i.id===item.id?quantity:i.quantity),0);
 if(total>req.user!.budget)return res.status(400).json({message:"Budget exceeded"});
 await prisma.cartItem.update({where:{id:item.id},data:{quantity}});
 return res.json({success:true,total});
});
router.delete("/",async(req:AuthRequest,res)=>{
 const cart=await prisma.cart.findUnique({where:{userId:req.user!.id}});
 if(cart)await prisma.cartItem.deleteMany({where:{cartId:cart.id}});
 return res.json({success:true});
});
export default router;
