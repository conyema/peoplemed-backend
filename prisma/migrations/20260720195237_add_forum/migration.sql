/*
  Warnings:

  - You are about to drop the column `licenseNumber` on the `Professional` table. All the data in the column will be lost.
  - You are about to drop the column `nyscCertificateUrl` on the `Professional` table. All the data in the column will be lost.
  - You are about to drop the column `verificationStatus` on the `Professional` table. All the data in the column will be lost.
  - You are about to drop the column `isVerified` on the `Recruiter` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Professional" DROP COLUMN "licenseNumber",
DROP COLUMN "nyscCertificateUrl",
DROP COLUMN "verificationStatus";

-- AlterTable
ALTER TABLE "Recruiter" DROP COLUMN "isVerified";

-- DropEnum
DROP TYPE "VerificationStatus";

-- CreateTable
CREATE TABLE "ForumPost" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForumPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForumComment" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ForumComment_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ForumPost" ADD CONSTRAINT "ForumPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForumComment" ADD CONSTRAINT "ForumComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "ForumPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForumComment" ADD CONSTRAINT "ForumComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
