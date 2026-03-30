-- CreateTable
CREATE TABLE "MisinterpretedResult" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "scenarioId" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "attempt" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MisinterpretedResult_pkey" PRIMARY KEY ("id")
);
