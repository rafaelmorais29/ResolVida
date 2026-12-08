-- Cobrança e recuperação de senha.
-- Campos de assinatura ficam no Workspace (multi-tenant); tokens de reset são
-- de uso único, com hash em repouso e expiração curta.

ALTER TABLE "Workspace"
  ADD COLUMN "trialUsedAt" TIMESTAMP(3),
  ADD COLUMN "planRenewsAt" TIMESTAMP(3),
  ADD COLUMN "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "billingProvider" TEXT,
  ADD COLUMN "billingCustomerId" TEXT,
  ADD COLUMN "billingSubscriptionId" TEXT,
  ADD COLUMN "billingCycle" "BillingCycle";

CREATE TABLE "PasswordResetToken" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");
CREATE INDEX "PasswordResetToken_userId_expiresAt_idx" ON "PasswordResetToken"("userId", "expiresAt");

ALTER TABLE "PasswordResetToken"
  ADD CONSTRAINT "PasswordResetToken_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
