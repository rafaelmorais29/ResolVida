ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "Problem" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Problem_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Problem_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Problem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ProblemStep" (
    "id" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "taskId" UUID,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "tool" TEXT,
    "completedAt" TIMESTAMP(3),
    "position" INTEGER NOT NULL,
    CONSTRAINT "ProblemStep_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProblemStep_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProblemStep_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "ProblemTurn" (
    "id" UUID NOT NULL,
    "problemId" UUID NOT NULL,
    "message" TEXT,
    "answer" TEXT,
    "risk" TEXT,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProblemTurn_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProblemTurn_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "Problem_workspaceId_userId_updatedAt_idx" ON "Problem"("workspaceId", "userId", "updatedAt");
CREATE INDEX "Problem_userId_idx" ON "Problem"("userId");
CREATE UNIQUE INDEX "ProblemStep_taskId_key" ON "ProblemStep"("taskId");
CREATE INDEX "ProblemStep_problemId_position_idx" ON "ProblemStep"("problemId", "position");
CREATE UNIQUE INDEX "ProblemTurn_problemId_position_key" ON "ProblemTurn"("problemId", "position");
