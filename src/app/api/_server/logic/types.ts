import z from "zod";

export enum Language {
    English = "English",
    Spanish = "Spanish",
    SpanishLatam = "Spanish Latam",
  }
  
  export enum Difficulty {
    EASY = "Easy",
    MEDIUM = "Medium",
    HARD = "Hard",
  }
  


export enum TopicCategory {
  MOVIES_TV = "Movies & TV",
  POP_CULTURE = "Pop Culture",
  MUSIC = "Music",

  ARTS_AND_DESIGN = "Arts & Design",

  HISTORY = "History",
  PHILOSOPHY = "Philosophy",
  PSYCHOLOGY_AND_SOCIETY = "Psychology & Society",

  SCIENCE = "Science",
  SPACE = "Space",
  TECHNOLOGY_AND_ENGINEERING = "Technology & Engineering",

  NATURE_AND_ANIMALS = "Nature & Animals",
  GEOGRAPHY = "Geography",

  SPORTS = "Sports",
  FOOD_AND_DRINK = "Food & Drink"
}

export const TopicCategorySchema = z.enum(
  Object.values(TopicCategory) as [string, ...string[]]
);

