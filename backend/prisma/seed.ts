import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";

const prisma = new PrismaClient();

const restaurants = JSON.parse(
  await readFile(
    new URL("./data/restaurants.json", import.meta.url),
    "utf-8"
  )
);

const dishes = JSON.parse(
  await readFile(
    new URL("./data/dishes.json", import.meta.url),
    "utf-8"
  )
);

async function main() {
  // ---------------- RESTAURANTS ----------------

  console.log("Importing restaurants...");

  const restaurantResult =
    await prisma.restaurant.createMany({
      data: restaurants.map((r) => ({
        id: r.id,
        name: r.name,
        city: r.city,

        cuisine: Array.isArray(r.cuisine)
          ? r.cuisine
          : [r.cuisine],

        description: r.description ?? null,

        latitude: r.lat ?? null,
        longitude: r.lng ?? null,

        rating: r.rating ?? 0,

        isOpen: r.isOpen ?? true,
      })),

      skipDuplicates: true,
    });

  console.log(
    "Restaurants inserted:",
    restaurantResult.count
  );

  // ---------------- VALIDATION ----------------

  console.log("Checking dish data...");

  const missingRestaurantIds = dishes.filter(
    (d) =>
      !(d.restaurantId ?? d.restaurant_id)
  );

  if (missingRestaurantIds.length > 0) {
    console.log(
      "First invalid dish:",
      missingRestaurantIds[0]
    );

    throw new Error(
      `${missingRestaurantIds.length} dishes have no restaurant ID`
    );
  }

  // ---------------- DISHES ----------------

  console.log("Importing dishes...");

  const dishResult =
    await prisma.dish.createMany({
      data: dishes.map((d) => ({
        id: d.id,

        restaurantId:
          d.restaurantId ??
          d.restaurant_id,

        name: d.name,

        description:
          d.description ?? null,

        price: d.price,

        isVeg:
          d.isVeg ??
          d.is_veg ??
          true,

        isJain:
          d.isJain ??
          d.is_jain ??
          false,

        spiceLevel:
          d.spiceLevel ??
          d.spice_level ??
          1,

        allergens: d.allergens ?? [],

        prepTime:
          d.prepTime ??
          d.prep_time ??
          15,

        rating: d.rating ?? 0,
      })),

      skipDuplicates: true,
    });

  console.log(
    "Dishes inserted:",
    dishResult.count
  );
}

main()
  .catch((error) => {
    console.error(
      "Dataset import failed:",
      error
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });