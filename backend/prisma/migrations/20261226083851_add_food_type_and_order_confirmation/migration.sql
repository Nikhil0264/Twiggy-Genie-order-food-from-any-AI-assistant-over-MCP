-- CreateEnum
CREATE TYPE "FoodType" AS ENUM ('VEG', 'EGG', 'NONVEG');

-- AlterTable
ALTER TABLE "Dish" ADD COLUMN     "foodType" "FoodType" NOT NULL DEFAULT 'VEG';

-- AddForeignKey
ALTER TABLE "OrderConfirmation" ADD CONSTRAINT "OrderConfirmation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
