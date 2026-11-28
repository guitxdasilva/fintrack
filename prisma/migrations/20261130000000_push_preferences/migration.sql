-- AlterTable
ALTER TABLE "PushDevice" ADD COLUMN     "notifyBudget" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyWeekly" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyWhatsapp" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "whatsappPhoneId" TEXT;

-- AddForeignKey
ALTER TABLE "PushDevice" ADD CONSTRAINT "PushDevice_whatsappPhoneId_fkey" FOREIGN KEY ("whatsappPhoneId") REFERENCES "WhatsappPhone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

