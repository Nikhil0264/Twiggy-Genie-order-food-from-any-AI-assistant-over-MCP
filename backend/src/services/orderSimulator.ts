
import prisma from "../config/prisma.ts";

const transitions = [
  { from: "PLACED" as const, to: "ACCEPTED" as const },
  { from: "ACCEPTED" as const, to: "PREPARING" as const },
  { from: "PREPARING" as const, to: "OUT_FOR_DELIVERY" as const },
  { from: "OUT_FOR_DELIVERY" as const, to: "DELIVERED" as const },
];

export function startOrderSimulator() {
  console.log("Order status simulator started");

  setInterval(async () => {
    try {
      for (const transition of transitions) {
        const orders = await prisma.order.findMany({
          where: {
            status: transition.from,
            updatedAt: {
              lte: new Date(Date.now() - 30_000),
            },
          },
          select: {
            id: true,
          },
          take: 50,
        });

        for (const order of orders) {
          const result = await prisma.order.updateMany({
            where: {
              id: order.id,
              status: transition.from,
            },
            data: {
              status: transition.to,
            },
          });

          if (result.count === 1) {
            console.log(
              `Order ${order.id}: ${transition.from} -> ${transition.to}`
            );
          }
        }
      }
    } catch (error) {
      console.error("Order simulator error:", error);
    }
  }, 10_000);
}
