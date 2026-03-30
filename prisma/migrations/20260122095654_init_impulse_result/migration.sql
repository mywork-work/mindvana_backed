-- CreateTable
CREATE TABLE "impulseResult" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "scenarioId" INTEGER NOT NULL,
    "total_time" INTEGER NOT NULL,
    "remaining_time" INTEGER NOT NULL,
    "impulse_score" INTEGER NOT NULL,
    "answer" TEXT,
    "success_score" DOUBLE PRECISION NOT NULL,
    "feedback" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "impulseResult_pkey" PRIMARY KEY ("id")
);
