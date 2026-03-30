-- AlterTable
ALTER TABLE "ChatSession" ADD COLUMN     "avgResponseMs" DOUBLE PRECISION,
ADD COLUMN     "comments" TEXT,
ADD COLUMN     "lastMessageAt" TIMESTAMP(3),
ADD COLUMN     "totalMessages" INTEGER NOT NULL DEFAULT 0;
