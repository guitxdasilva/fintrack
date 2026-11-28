-- CreateTable
CREATE TABLE "WhatsappPhone" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,

    CONSTRAINT "WhatsappPhone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WhatsappPhone_key_key" ON "WhatsappPhone"("key");

-- CreateIndex
CREATE INDEX "WhatsappPhone_userId_idx" ON "WhatsappPhone"("userId");

-- AddForeignKey
ALTER TABLE "WhatsappPhone" ADD CONSTRAINT "WhatsappPhone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Keep numbers already linked (one per user until now)
INSERT INTO "WhatsappPhone" ("id", "phone", "key", "userId")
SELECT gen_random_uuid()::text, "whatsappPhone", "whatsappKey", "id"
FROM "User"
WHERE "whatsappPhone" IS NOT NULL AND "whatsappKey" IS NOT NULL;

-- AlterTable
ALTER TABLE "WhatsappMessage" ADD COLUMN     "phoneId" TEXT;

-- AddForeignKey
ALTER TABLE "WhatsappMessage" ADD CONSTRAINT "WhatsappMessage_phoneId_fkey" FOREIGN KEY ("phoneId") REFERENCES "WhatsappPhone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Messages received so far came from the user's only number
UPDATE "WhatsappMessage" m
SET "phoneId" = p."id"
FROM "WhatsappPhone" p
WHERE p."userId" = m."userId";

-- DropIndex
DROP INDEX "User_whatsappKey_key";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "whatsappKey",
DROP COLUMN "whatsappPhone";
