/*
  Warnings:

  - The values [PROFESSIONAL,RECRUITER,ADMIN] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `medicalProfession` on the `Professional` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('unverified', 'pending', 'verified');

-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('professional', 'recruiter', 'admin');
ALTER TABLE "public"."User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'professional';
COMMIT;

-- AlterTable
ALTER TABLE "ForumComment" ADD COLUMN     "replyTo" TEXT;

-- AlterTable
ALTER TABLE "Professional" DROP COLUMN "medicalProfession",
ADD COLUMN     "licenceNumber" TEXT,
ADD COLUMN     "nyscCertUrl" TEXT,
ADD COLUMN     "specialization" TEXT,
ADD COLUMN     "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'unverified';

-- AlterTable
ALTER TABLE "Recruiter" ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "location" DROP NOT NULL;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'professional';
