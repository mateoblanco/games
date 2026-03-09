-- Enforce one attempt per user for each daily game.
-- Since dailyGameId is nullable, themed sessions (null dailyGameId) are unaffected in PostgreSQL.
CREATE UNIQUE INDEX "GameSession_userId_dailyGameId_key" ON "GameSession"("userId", "dailyGameId");
