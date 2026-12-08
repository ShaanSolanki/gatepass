/*
  Warnings:

  - You are about to drop the column `locked` on the `FormField` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FormField" DROP COLUMN "locked",
ADD COLUMN     "systemKey" TEXT;
