-- CreateTable
CREATE TABLE "DigitalResult" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "scenarioId" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "attempt" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DigitalResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlaygroundResult" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "scenarioId" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "attempt" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlaygroundResult_pkey" PRIMARY KEY ("id")
);
