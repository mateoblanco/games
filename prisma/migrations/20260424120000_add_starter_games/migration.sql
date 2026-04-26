-- Add STARTER mode and shared starter catalog storage.
ALTER TYPE "GameMode" ADD VALUE 'STARTER';

CREATE TABLE "StarterGame" (
    "id" TEXT NOT NULL,
    "gameType" "GameType" NOT NULL,
    "mode" "GameMode" NOT NULL DEFAULT 'STARTER',
    "locale" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "payloadJson" JSONB NOT NULL,
    "metadataJson" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StarterGame_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "GameSession" ADD COLUMN "starterGameId" TEXT;

CREATE UNIQUE INDEX "StarterGame_gameType_locale_slug_key" ON "StarterGame"("gameType", "locale", "slug");
CREATE INDEX "StarterGame_gameType_locale_isPublished_sortOrder_idx" ON "StarterGame"("gameType", "locale", "isPublished", "sortOrder");
CREATE INDEX "GameSession_starterGameId_idx" ON "GameSession"("starterGameId");

ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_starterGameId_fkey"
FOREIGN KEY ("starterGameId") REFERENCES "StarterGame"("id") ON DELETE SET NULL ON UPDATE CASCADE;
