-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "GameType" AS ENUM ('TRIVIA', 'CROSSWORD');

-- CreateEnum
CREATE TYPE "GameMode" AS ENUM ('DAILY', 'THEMED');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'FINISHED', 'GAVE_UP');

-- CreateEnum
CREATE TYPE "DailyStatus" AS ENUM ('PUBLISHED', 'FAILED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('ANSWER_SUBMITTED', 'POWERUP_USED', 'QUESTION_TIMEOUT', 'WORD_CHECKED', 'GIVE_UP', 'FINISH');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "clerkUserId" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "preferredLocale" TEXT,
    "timezone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyGame" (
    "id" TEXT NOT NULL,
    "gameType" "GameType" NOT NULL,
    "mode" "GameMode" NOT NULL DEFAULT 'DAILY',
    "locale" TEXT NOT NULL,
    "dailyDate" DATE NOT NULL,
    "payloadJson" JSONB NOT NULL,
    "metadataJson" JSONB NOT NULL,
    "status" "DailyStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gameType" "GameType" NOT NULL,
    "mode" "GameMode" NOT NULL,
    "locale" TEXT NOT NULL,
    "dailyGameId" TEXT,
    "topic" TEXT,
    "status" "SessionStatus" NOT NULL,
    "scoreJson" JSONB NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "durationSec" INTEGER,
    "powerUpsUsedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameEvent" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "eventType" "EventType" NOT NULL,
    "eventAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payloadJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserStats" (
    "userId" TEXT NOT NULL,
    "streakCurrent" INTEGER NOT NULL DEFAULT 0,
    "streakBest" INTEGER NOT NULL DEFAULT 0,
    "medalStar" INTEGER NOT NULL DEFAULT 0,
    "medalGold" INTEGER NOT NULL DEFAULT 0,
    "medalSilver" INTEGER NOT NULL DEFAULT 0,
    "medalBronze" INTEGER NOT NULL DEFAULT 0,
    "crosswordDailyCount" INTEGER NOT NULL DEFAULT 0,
    "crosswordThemedCount" INTEGER NOT NULL DEFAULT 0,
    "triviaDailyCount" INTEGER NOT NULL DEFAULT 0,
    "triviaThemedCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserStats_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_clerkUserId_key" ON "User"("clerkUserId");

-- CreateIndex
CREATE INDEX "DailyGame_dailyDate_idx" ON "DailyGame"("dailyDate");

-- CreateIndex
CREATE UNIQUE INDEX "DailyGame_gameType_locale_dailyDate_key" ON "DailyGame"("gameType", "locale", "dailyDate");

-- CreateIndex
CREATE INDEX "GameSession_userId_startedAt_idx" ON "GameSession"("userId", "startedAt" DESC);

-- CreateIndex
CREATE INDEX "GameSession_dailyGameId_idx" ON "GameSession"("dailyGameId");

-- CreateIndex
CREATE INDEX "GameSession_gameType_mode_startedAt_idx" ON "GameSession"("gameType", "mode", "startedAt" DESC);

-- CreateIndex
CREATE INDEX "GameEvent_sessionId_eventAt_idx" ON "GameEvent"("sessionId", "eventAt");

-- AddForeignKey
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_dailyGameId_fkey" FOREIGN KEY ("dailyGameId") REFERENCES "DailyGame"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameEvent" ADD CONSTRAINT "GameEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserStats" ADD CONSTRAINT "UserStats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
