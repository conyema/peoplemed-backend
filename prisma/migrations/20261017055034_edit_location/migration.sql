/*
  Warnings:

  - You are about to drop the column `state` on the `Job` table. All the data in the column will be lost.
  - You are about to drop the column `location` on the `Professional` table. All the data in the column will be lost.
  - You are about to drop the column `location` on the `Recruiter` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX `Job_state_idx` ON `Job`;

-- DropIndex
DROP INDEX `Professional_location_idx` ON `Professional`;

-- DropIndex
DROP INDEX `Recruiter_location_idx` ON `Recruiter`;

-- AlterTable
ALTER TABLE `Job` DROP COLUMN `state`,
    ADD COLUMN `city` VARCHAR(191) NULL,
    ADD COLUMN `country` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Professional` DROP COLUMN `location`,
    ADD COLUMN `city` VARCHAR(191) NULL,
    ADD COLUMN `country` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Recruiter` DROP COLUMN `location`,
    ADD COLUMN `city` VARCHAR(191) NULL,
    ADD COLUMN `country` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `Job_country_idx` ON `Job`(`country`);

-- CreateIndex
CREATE INDEX `Job_city_idx` ON `Job`(`city`);

-- CreateIndex
CREATE INDEX `Professional_country_idx` ON `Professional`(`country`);

-- CreateIndex
CREATE INDEX `Professional_city_idx` ON `Professional`(`city`);

-- CreateIndex
CREATE INDEX `Recruiter_country_idx` ON `Recruiter`(`country`);

-- CreateIndex
CREATE INDEX `Recruiter_city_idx` ON `Recruiter`(`city`);
