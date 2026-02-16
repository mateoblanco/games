// topics.ts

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

export type Topic = {
    name: string
    category: TopicCategory
}

export const MOVIES_TV_TOPICS: Topic[] = [
    { name: "Stranger Things", category: TopicCategory.MOVIES_TV },
    { name: "Breaking Bad", category: TopicCategory.MOVIES_TV },
    { name: "Better Call Saul", category: TopicCategory.MOVIES_TV },
    { name: "How I Met Your Mother", category: TopicCategory.MOVIES_TV },
    { name: "Friends", category: TopicCategory.MOVIES_TV },
    { name: "The Office", category: TopicCategory.MOVIES_TV },
    { name: "90s TV Shows", category: TopicCategory.MOVIES_TV },
    { name: "2000s TV Shows", category: TopicCategory.MOVIES_TV },
    { name: "Netflix Shows", category: TopicCategory.MOVIES_TV },
    { name: "Disney Movies", category: TopicCategory.MOVIES_TV },
    { name: "Pixar Movies", category: TopicCategory.MOVIES_TV },
    { name: "Animated Movies", category: TopicCategory.MOVIES_TV },
    { name: "Classic Movies", category: TopicCategory.MOVIES_TV },
    { name: "Oscar-Winning Movies", category: TopicCategory.MOVIES_TV },
    { name: "Science Fiction Movies", category: TopicCategory.MOVIES_TV },
    { name: "Fantasy Movies", category: TopicCategory.MOVIES_TV },
    { name: "Horror Movies", category: TopicCategory.MOVIES_TV },
    { name: "Romantic Comedies", category: TopicCategory.MOVIES_TV },
    { name: "Film Theory", category: TopicCategory.MOVIES_TV }
]

export const POP_CULTURE_TOPICS: Topic[] = [
    { name: "Star Wars", category: TopicCategory.POP_CULTURE },
    { name: "Marvel Cinematic Universe", category: TopicCategory.POP_CULTURE },
    { name: "DC Comics", category: TopicCategory.POP_CULTURE },
    { name: "Harry Potter", category: TopicCategory.POP_CULTURE },
    { name: "Harry Potter and the Order of the Phoenix", category: TopicCategory.POP_CULTURE },
    { name: "Lord of the Rings", category: TopicCategory.POP_CULTURE },
    { name: "Game of Thrones", category: TopicCategory.POP_CULTURE }
]

export const MUSIC_TOPICS: Topic[] = [
    { name: "Taylor Swift", category: TopicCategory.MUSIC },
    { name: "BTS", category: TopicCategory.MUSIC },
    { name: "Pink Floyd", category: TopicCategory.MUSIC },
    { name: "The Beatles", category: TopicCategory.MUSIC },
    { name: "Queen", category: TopicCategory.MUSIC },
    { name: "Michael Jackson", category: TopicCategory.MUSIC },
    { name: "Hip Hop History", category: TopicCategory.MUSIC },
    { name: "Rock Music", category: TopicCategory.MUSIC },
    { name: "Pop Music", category: TopicCategory.MUSIC },
    { name: "Jazz Music", category: TopicCategory.MUSIC },
    { name: "Classical Music", category: TopicCategory.MUSIC },
    { name: "90s Music", category: TopicCategory.MUSIC },
    { name: "2000s Pop Music", category: TopicCategory.MUSIC },
    { name: "Music Theory", category: TopicCategory.MUSIC },
    { name: "Musical Instruments", category: TopicCategory.MUSIC },
    { name: "Songwriting", category: TopicCategory.MUSIC },
    { name: "Sound and Acoustics", category: TopicCategory.MUSIC },
    { name: "Music Genres", category: TopicCategory.MUSIC }
]

export const ARTS_AND_DESIGN_TOPICS: Topic[] = [
    { name: "Arts", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Fine Arts", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Visual Arts", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Modern Art", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Renaissance Art", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Famous Painters", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Vincent van Gogh", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Leonardo da Vinci", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Pablo Picasso", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Salvador Dali", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Claude Monet", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Rembrandt", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Famous Sculptures", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Graphic Design", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Typography", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Color Theory", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Photography", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Architecture", category: TopicCategory.ARTS_AND_DESIGN },
    { name: "Fashion History", category: TopicCategory.ARTS_AND_DESIGN }
]

export const HISTORY_TOPICS: Topic[] = [
    { name: "World History", category: TopicCategory.HISTORY },
    { name: "Ancient Civilizations", category: TopicCategory.HISTORY },
    { name: "The Roman Empire", category: TopicCategory.HISTORY },
    { name: "Ancient Greece", category: TopicCategory.HISTORY },
    { name: "Middle Ages", category: TopicCategory.HISTORY },
    { name: "Medieval History", category: TopicCategory.HISTORY },
    { name: "Modern History", category: TopicCategory.HISTORY },
    { name: "World Wars", category: TopicCategory.HISTORY },
    { name: "Second World War", category: TopicCategory.HISTORY },
    { name: "Cold War", category: TopicCategory.HISTORY },
    { name: "French Revolution", category: TopicCategory.HISTORY },
    { name: "American Revolution", category: TopicCategory.HISTORY },
    { name: "Latin American History", category: TopicCategory.HISTORY }
]

export const PHILOSOPHY_TOPICS: Topic[] = [
    { name: "Philosophy", category: TopicCategory.PHILOSOPHY },
    { name: "Ethics", category: TopicCategory.PHILOSOPHY }
]

export const PSYCHOLOGY_AND_SOCIETY_TOPICS: Topic[] = [
    { name: "Sociology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
    { name: "Psychology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
    { name: "Human Behavior", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
    { name: "Cultural Studies", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
    { name: "Mental Health", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY }
]

export const SCIENCE_TOPICS: Topic[] = [
    { name: "Science", category: TopicCategory.SCIENCE },
    { name: "Physics", category: TopicCategory.SCIENCE },
    { name: "Chemistry", category: TopicCategory.SCIENCE },
    { name: "Biology", category: TopicCategory.SCIENCE },
    { name: "Scientific Discoveries", category: TopicCategory.SCIENCE },
    { name: "Famous Experiments", category: TopicCategory.SCIENCE },
    { name: "Scientific Laws", category: TopicCategory.SCIENCE },
    { name: "Energy and Matter", category: TopicCategory.SCIENCE },

    // moved from "Health"
    { name: "Anatomy and Physiology", category: TopicCategory.SCIENCE },
    { name: "Human Body", category: TopicCategory.SCIENCE },
    { name: "Genetics", category: TopicCategory.SCIENCE },
    { name: "Neuroscience", category: TopicCategory.SCIENCE },
    { name: "Medicine", category: TopicCategory.SCIENCE },
    { name: "Public Health", category: TopicCategory.SCIENCE },
    { name: "Sports Science", category: TopicCategory.SCIENCE }
]

export const SPACE_TOPICS: Topic[] = [
    { name: "Earth and Sun", category: TopicCategory.SPACE },
    { name: "Space", category: TopicCategory.SPACE },
    { name: "Astronomy", category: TopicCategory.SPACE },
    { name: "Astrophysics", category: TopicCategory.SPACE },
    { name: "Planets", category: TopicCategory.SPACE },
    { name: "Black Holes", category: TopicCategory.SPACE },
    { name: "The Solar System", category: TopicCategory.SPACE },
    { name: "Space Exploration", category: TopicCategory.SPACE },
    { name: "Space Missions", category: TopicCategory.SPACE },
    { name: "Rockets and Satellites", category: TopicCategory.SPACE },
    { name: "Life in Space", category: TopicCategory.SPACE },
    { name: "The Universe", category: TopicCategory.SPACE }
]

export const TECHNOLOGY_AND_ENGINEERING_TOPICS: Topic[] = [
    { name: "Technology", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Artificial Intelligence", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Artificial Intelligence Basics", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Machine Learning Concepts", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Robotics", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Computer Science", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Programming Basics", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Web Development", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Internet History", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Future Technology", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
    { name: "Ethics in Technology", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING }
]

export const NATURE_AND_ANIMALS_TOPICS: Topic[] = [
    { name: "Natural Wonders", category: TopicCategory.NATURE_AND_ANIMALS },
    { name: "National Parks", category: TopicCategory.NATURE_AND_ANIMALS },
    { name: "Nature", category: TopicCategory.NATURE_AND_ANIMALS },
    { name: "Wildlife", category: TopicCategory.NATURE_AND_ANIMALS },
    { name: "Endangered Species", category: TopicCategory.NATURE_AND_ANIMALS },
    { name: "Ecosystems", category: TopicCategory.NATURE_AND_ANIMALS }
]

export const GEOGRAPHY_TOPICS: Topic[] = [
    { name: "Geography", category: TopicCategory.GEOGRAPHY },
    { name: "World Geography", category: TopicCategory.GEOGRAPHY },
    { name: "World Capitals", category: TopicCategory.GEOGRAPHY },
    { name: "Countries of the World", category: TopicCategory.GEOGRAPHY },
    { name: "Flags of the World", category: TopicCategory.GEOGRAPHY },
    { name: "Mountains and Rivers", category: TopicCategory.GEOGRAPHY },
    { name: "Oceans and Seas", category: TopicCategory.GEOGRAPHY }
]

export const SPORTS_TOPICS: Topic[] = [
    { name: "Sports", category: TopicCategory.SPORTS },
    { name: "Soccer", category: TopicCategory.SPORTS },
    { name: "Basketball", category: TopicCategory.SPORTS },
    { name: "Tennis", category: TopicCategory.SPORTS },
    { name: "Olympic Games", category: TopicCategory.SPORTS },
    { name: "World Cup", category: TopicCategory.SPORTS },
    { name: "Champions League", category: TopicCategory.SPORTS },
    { name: "Lionel Messi", category: TopicCategory.SPORTS },
    { name: "Cristiano Ronaldo", category: TopicCategory.SPORTS },
    { name: "LeBron James", category: TopicCategory.SPORTS },
    { name: "Michael Jordan", category: TopicCategory.SPORTS },
    { name: "Real Madrid", category: TopicCategory.SPORTS },
    { name: "FC Barcelona", category: TopicCategory.SPORTS },
    { name: "NBA History", category: TopicCategory.SPORTS },
    { name: "FIFA World Cup History", category: TopicCategory.SPORTS }
]

export const FOOD_AND_DRINK_TOPICS: Topic[] = [
    { name: "Food and Cuisine", category: TopicCategory.FOOD_AND_DRINK },
    { name: "World Cuisines", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Italian Food", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Street Food", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Desserts", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Food Science", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Cooking Techniques", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Spices and Herbs", category: TopicCategory.FOOD_AND_DRINK },
    { name: "Beverages", category: TopicCategory.FOOD_AND_DRINK }
]

export const TOPICS: Topic[] = [
    ...MOVIES_TV_TOPICS,
    ...POP_CULTURE_TOPICS,
    ...MUSIC_TOPICS,

    ...ARTS_AND_DESIGN_TOPICS,

    ...HISTORY_TOPICS,
    ...PHILOSOPHY_TOPICS,
    ...PSYCHOLOGY_AND_SOCIETY_TOPICS,

    ...SCIENCE_TOPICS,
    ...SPACE_TOPICS,
    ...TECHNOLOGY_AND_ENGINEERING_TOPICS,

    ...NATURE_AND_ANIMALS_TOPICS,
    ...GEOGRAPHY_TOPICS,

    ...SPORTS_TOPICS,
    ...FOOD_AND_DRINK_TOPICS
]