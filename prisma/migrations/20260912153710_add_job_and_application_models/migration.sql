-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('draft', 'active', 'closed');

-- CreateEnum
CREATE TYPE "WorkArrangement" AS ENUM ('on_site', 'hybrid', 'remote');

-- CreateEnum
CREATE TYPE "EducationRequirement" AS ENUM ('diploma', 'bachelors', 'masters', 'doctorate', 'other');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('full_time', 'part_time', 'locum', 'contract');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('submitted', 'reviewing', 'shortlisted', 'rejected');

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "recruiterId" TEXT NOT NULL,
    "jobTitle" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'active',
    "requiredExperience" INTEGER NOT NULL,
    "certifications" TEXT[],
    "salaryRange" TEXT,
    "workArrangement" "WorkArrangement" NOT NULL DEFAULT 'on_site',
    "requiredSkills" TEXT[],
    "educationRequirements" "EducationRequirement" NOT NULL DEFAULT 'bachelors',
    "state" TEXT NOT NULL,
    "jobType" "JobType" NOT NULL DEFAULT 'full_time',
    "jobDescription" TEXT NOT NULL,
    "responsibility" TEXT NOT NULL,
    "aiMatchingEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobApplication" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'submitted',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JobApplication_jobId_professionalId_key" ON "JobApplication"("jobId", "professionalId");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "Recruiter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "Professional"("id") ON DELETE CASCADE ON UPDATE CASCADE;
