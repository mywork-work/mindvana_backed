/*
  Warnings:

  - The primary key for the `impulseController` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `impulseResult` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- AlterTable
ALTER TABLE "impulseController" DROP CONSTRAINT "impulseController_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "impulseController_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "impulseController_id_seq";

-- AlterTable
ALTER TABLE "impulseResult" DROP CONSTRAINT "impulseResult_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "impulseResult_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "impulseResult_id_seq";
