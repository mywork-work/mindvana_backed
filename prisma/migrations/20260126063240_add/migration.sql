-- CreateTable
CREATE TABLE "GameClassVisibility" (
    "id" SERIAL NOT NULL,
    "gameName" VARCHAR(150) NOT NULL,
    "className" VARCHAR(50) NOT NULL,
    "isVisible" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameClassVisibility_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameClassVisibility_gameName_idx" ON "GameClassVisibility"("gameName");

-- CreateIndex
CREATE INDEX "GameClassVisibility_className_idx" ON "GameClassVisibility"("className");

-- CreateIndex
CREATE UNIQUE INDEX "GameClassVisibility_gameName_className_key" ON "GameClassVisibility"("gameName", "className");
