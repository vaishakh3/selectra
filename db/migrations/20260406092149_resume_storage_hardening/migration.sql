-- AlterTable
ALTER TABLE "Candidate" ADD COLUMN     "resumeFileName" TEXT,
ADD COLUMN     "resumeMimeType" TEXT,
ADD COLUMN     "resumeSizeBytes" INTEGER,
ADD COLUMN     "resumeStoragePath" TEXT;
