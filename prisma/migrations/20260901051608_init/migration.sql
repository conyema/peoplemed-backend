/*
  Warnings:

  - You are about to drop the column `fullName` on the `Professional` table. All the data in the column will be lost.
  - You are about to drop the column `companyName` on the `Recruiter` table. All the data in the column will be lost.
  - You are about to drop the `ForumComment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ForumPost` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `firstName` to the `Professional` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastName` to the `Professional` table without a default value. This is not possible if the table is not empty.
  - Added the required column `firstName` to the `Recruiter` table without a default value. This is not possible if the table is not empty.
  - Added the required column `institutionName` to the `Recruiter` table without a default value. This is not possible if the table is not empty.
  - Added the required column `institutionType` to the `Recruiter` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastName` to the `Recruiter` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ForumComment" DROP CONSTRAINT "ForumComment_authorId_fkey";

-- DropForeignKey
ALTER TABLE "ForumComment" DROP CONSTRAINT "ForumComment_postId_fkey";

-- DropForeignKey
ALTER TABLE "ForumPost" DROP CONSTRAINT "ForumPost_authorId_fkey";

-- AlterTable
ALTER TABLE "Professional" DROP COLUMN "fullName",
ADD COLUMN     "firstName" TEXT NOT NULL,
ADD COLUMN     "lastName" TEXT NOT NULL,
ADD COLUMN     "location" TEXT;

-- AlterTable
ALTER TABLE "Recruiter" DROP COLUMN "companyName",
ADD COLUMN     "cacReg" TEXT,
ADD COLUMN     "firstName" TEXT NOT NULL,
ADD COLUMN     "institutionName" TEXT NOT NULL,
ADD COLUMN     "institutionType" TEXT NOT NULL,
ADD COLUMN     "lastName" TEXT NOT NULL;

-- DropTable
DROP TABLE "ForumComment";

-- DropTable
DROP TABLE "ForumPost";

-- CreateTable
CREATE TABLE "Post" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "replyTo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
