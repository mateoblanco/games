ALTER TABLE "GameSession"
ADD COLUMN "aiModelsJson" JSONB,
ADD COLUMN "aiInputTokens" INTEGER,
ADD COLUMN "aiOutputTokens" INTEGER,
ADD COLUMN "aiTotalTokens" INTEGER,
ADD COLUMN "aiCostUsd" DECIMAL(14, 8),
ADD COLUMN "aiUsageJson" JSONB;
