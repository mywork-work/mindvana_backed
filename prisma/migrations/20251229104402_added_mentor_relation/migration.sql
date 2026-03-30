-- CreateTable
CREATE TABLE "_UserMentors" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_UserMentors_AB_unique" ON "_UserMentors"("A", "B");

-- CreateIndex
CREATE INDEX "_UserMentors_B_index" ON "_UserMentors"("B");

-- AddForeignKey
ALTER TABLE "_UserMentors" ADD CONSTRAINT "_UserMentors_A_fkey" FOREIGN KEY ("A") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserMentors" ADD CONSTRAINT "_UserMentors_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
