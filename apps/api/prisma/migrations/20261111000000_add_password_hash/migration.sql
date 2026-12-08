-- Autenticação por e-mail e senha.
-- Contas OAuth e a conta de demonstração continuam sem senha (NULL).
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;
