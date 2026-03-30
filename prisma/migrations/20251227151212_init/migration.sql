/*
  Warnings:

  - Added the required column `password` to the `User` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `role` on the `User` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'MENTOR', 'EDUCATOR', 'ADMIN');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "availability" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "className" TEXT,
ADD COLUMN     "password" TEXT NOT NULL,
ADD COLUMN     "school" TEXT,
ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
DROP COLUMN "role",
ADD COLUMN     "role" "Role" NOT NULL;
