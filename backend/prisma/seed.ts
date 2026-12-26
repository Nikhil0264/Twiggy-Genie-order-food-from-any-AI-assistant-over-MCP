
import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";

const prisma = new PrismaClient();

type FoodType = "VEG" | "EGG" | "NONVEG";

const restaurants = JSON.parse(
  await readFile(
    new URL("../data/restaurants.json", import.meta.url),
    "utf-8"
  )
);

const dishes = JSON.parse(
  await readFile(
    new URL("../data/dishes.json", import.meta.url),
    "utf-8"
  )
);

function getFoodType(dish: any): FoodType {
  const value = String(
    dish.veg_type ?? dish.foodType ?? dish.food_type ?? ""
  )
    .trim()
    .toLowerCase();

  const mapping: Record<string, FoodType> = {
    veg: "VEG",
    vegetarian: "VEG",
    egg: "EGG",
    eggetarian: "EGG",
    nonveg: "NONVEG",
    non_veg: "NONVEG",
    "non-veg": "NONVEG",
    nonvegetarian: "NONVEG",
  };

  const foodType = mapping[value];

  if (!foodType) {
    throw new Error(
      `Invalid food type "${value}" for dish ${dish.id}`
    );
  }

  return foodType;
}

function chunks<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];

  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }

  return result;
}

function validateDataset() {
  if (!Array.isArray(restaurants) || !Array.isArray(dishes)) {
    throw new Error("Restaurant and dish datasets must be JSON arrays");
  }

  const restaurantIds = new Set<string>();
  const dishIds = new Set<string>();

  for (const restaurant of restaurants) {
    if (!restaurant.id || !restaurant.name || !restaurant.city) {
      throw new Error(
        `Invalid restaurant record: ${JSON.stringify(restaurant)}`
      );
    }

    if (restaurantIds.has(restaurant.id)) {
      throw new Error(`Duplicate restaurant ID: ${restaurant.id}`);
    }

    restaurantIds.add(restaurant.id);
  }

  for (const dish of dishes) {
    if (!dish.id || !dish.name || !dish.price) {
      throw new Error(
        `Invalid dish record: ${JSON.stringify(dish)}`
      );
    }

    if (dishIds.has(dish.id)) {
      throw new Error(`Duplicate dish ID: ${dish.id}`);
    }

    dishIds.add(dish.id);

    const restaurantId = dish.restaurant_id ?? dish.restaurantId;

    if (!restaurantIds.has(restaurantId)) {
      throw new Error(
        `Dish ${dish.id} references unknown restaurant ${restaurantId}`
      );
    }

    // Validate food classification before writing anything.
    getFoodType(dish);
  }
}

async function main() {
  console.log("Validating dataset...");
  validateDataset();

  console.log(`Restaurants found: ${restaurants.length}`);
  console.log(`Dishes found: ${dishes.length}`);

  // ---------------- RESTAURANTS ----------------

  console.log("Importing/updating restaurants...");

  let restaurantCount = 0;

  // Keep the pooler load low so batches do not open too many connections at once.
  for (const batch of chunks(restaurants, 5)) {
    await Promise.all(
      batch.map((r: any) => {
        const data = {
          name: r.name,
          city: r.city,

          cuisine: Array.isArray(r.cuisine)
            ? r.cuisine
            : [r.cuisine],

          description: r.description ?? null,

          latitude: r.lat ?? r.latitude ?? null,
          longitude: r.lng ?? r.longitude ?? null,

          rating: r.rating ?? 0,
          isOpen: r.is_open ?? r.isOpen ?? true,
          isActive: true,
        };

        return prisma.restaurant.upsert({
          where: { id: r.id },
          create: {
            id: r.id,
            ...data,
          },
          update: data,
        });
      })
    );

    restaurantCount += batch.length;
  }

  console.log(`Restaurants imported/updated: ${restaurantCount}`);

  // ---------------- DISHES ----------------

  console.log("Importing/updating dishes...");

  let dishCount = 0;

  for (const batch of chunks(dishes, 5)) {
    await Promise.all(
      batch.map((d: any) => {
        const foodType = getFoodType(d);

        const data = {
          restaurantId: d.restaurant_id ?? d.restaurantId,

          name: d.name,
          description: d.description ?? null,
          price: d.price,

          foodType,

          // Retained temporarily for compatibility with existing routes.
          // The backend will be migrated to foodType in the next steps.
          isVeg: foodType === "VEG",

          isJain:
            d.jain_friendly ??
            d.isJain ??
            d.is_jain ??
            false,

          spiceLevel:
            d.spice_level ??
            d.spiceLevel ??
            1,

          allergens: Array.isArray(d.allergens)
            ? d.allergens
            : [],

          prepTime:
            d.prep_minutes ??
            d.prepTime ??
            d.prep_time ??
            15,

          rating: d.rating ?? 0,
          isActive: true,
        };

        return prisma.dish.upsert({
          where: { id: d.id },
          create: {
            id: d.id,
            ...data,
          },
          update: data,
        });
      })
    );

    dishCount += batch.length;
  }

  console.log(`Dishes imported/updated: ${dishCount}`);
  console.log("Dataset import completed successfully.");
}

main()
  .catch((error) => {
    console.error("Dataset import failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
