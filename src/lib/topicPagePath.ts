import { GameType } from "@/store/atoms/common";

const collapseTopicWhitespace = (value: string): string =>
  value.trim().replace(/\s+/g, " ");

export const buildTopicRouteSegment = (topicName: string): string =>
  encodeURIComponent(collapseTopicWhitespace(topicName).replace(/\s+/g, "-"));

export const getTopicPagePath = (
  gameType: GameType.CROSSWORD | GameType.TRIVIA,
  topicName: string,
): string => {
  const gamePath = gameType === GameType.CROSSWORD ? "crossword" : "trivia";

  return `/${gamePath}/${buildTopicRouteSegment(topicName)}`;
};
