-- AlterEnum
ALTER TYPE "call_event_type" ADD VALUE 'OUTBOUND_CALL_INITIATED';

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "outbound_triggered" BOOLEAN NOT NULL DEFAULT false;
