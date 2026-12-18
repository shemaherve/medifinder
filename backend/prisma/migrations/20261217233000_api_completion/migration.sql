ALTER TABLE "users"
ADD COLUMN "avatarUrl" VARCHAR(500);

ALTER TABLE "pharmacy_profiles"
ADD COLUMN "photoUrl" VARCHAR(500),
ADD COLUMN "notifyReservationEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "notifyReservationSms" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "notifyLowStock" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "password_reset_tokens" (
  "id" UUID NOT NULL,
  "tokenHash" CHAR(64) NOT NULL,
  "userId" UUID NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "password_reset_tokens_tokenHash_key"
ON "password_reset_tokens"("tokenHash");

CREATE INDEX "password_reset_tokens_userId_expiresAt_idx"
ON "password_reset_tokens"("userId", "expiresAt");

ALTER TABLE "password_reset_tokens"
ADD CONSTRAINT "password_reset_tokens_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
