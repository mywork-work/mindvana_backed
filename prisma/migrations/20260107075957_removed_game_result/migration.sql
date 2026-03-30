/*
  Warnings:

  - You are about to drop the column `result` on the `Game` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Game" DROP COLUMN "result";

-- DropEnum
DROP TYPE "GameResult";
