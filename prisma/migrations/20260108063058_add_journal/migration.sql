-- AlterTable
ALTER TABLE "Journal" ADD COLUMN     "emoji" TEXT,
ADD COLUMN     "modeColor" TEXT,
ADD COLUMN     "sticker" TEXT,
ALTER COLUMN "title" DROP NOT NULL,
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "feeling" DROP NOT NULL;
