-- CreateTable
CREATE TABLE "PublicGame" (
    "id" TEXT NOT NULL,
    "ownerUserId" TEXT NOT NULL,
    "sourceSessionId" TEXT NOT NULL,
    "gameType" "GameType" NOT NULL,
    "locale" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "payloadJson" JSONB NOT NULL,
    "metadataJson" JSONB NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicGameAttempt" (
    "id" TEXT NOT NULL,
    "publicGameId" TEXT NOT NULL,
    "playerActorId" TEXT NOT NULL,
    "playerUserId" TEXT,
    "playerDisplayName" TEXT NOT NULL,
    "isGuest" BOOLEAN NOT NULL,
    "runtimeSessionId" TEXT NOT NULL,
    "status" "SessionStatus" NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "durationSec" INTEGER,
    "medal" TEXT,
    "resultLabel" TEXT,
    "resultRatio" DOUBLE PRECISION,
    "resultValue" INTEGER,
    "resultTotal" INTEGER,
    "powerUpsUsedCount" INTEGER NOT NULL DEFAULT 0,
    "scoreJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicGameAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PublicGame_sourceSessionId_key" ON "PublicGame"("sourceSessionId");

-- CreateIndex
CREATE INDEX "PublicGame_gameType_locale_idx" ON "PublicGame"("gameType", "locale");

-- CreateIndex
CREATE INDEX "PublicGame_ownerUserId_createdAt_idx" ON "PublicGame"("ownerUserId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "PublicGameAttempt_runtimeSessionId_key" ON "PublicGameAttempt"("runtimeSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicGameAttempt_publicGameId_playerActorId_key" ON "PublicGameAttempt"("publicGameId", "playerActorId");

-- CreateIndex
CREATE INDEX "PublicGameAttempt_publicGameId_status_endedAt_idx" ON "PublicGameAttempt"("publicGameId", "status", "endedAt" ASC);

-- CreateIndex
CREATE INDEX "PublicGameAttempt_playerUserId_createdAt_idx" ON "PublicGameAttempt"("playerUserId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "PublicGame" ADD CONSTRAINT "PublicGame_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicGame" ADD CONSTRAINT "PublicGame_sourceSessionId_fkey" FOREIGN KEY ("sourceSessionId") REFERENCES "GameSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicGameAttempt" ADD CONSTRAINT "PublicGameAttempt_publicGameId_fkey" FOREIGN KEY ("publicGameId") REFERENCES "PublicGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicGameAttempt" ADD CONSTRAINT "PublicGameAttempt_playerUserId_fkey" FOREIGN KEY ("playerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
