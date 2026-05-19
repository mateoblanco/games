// topics.ts

import { TopicCategory } from "@/server/logic/types"




export type Topic = {
  es: string
  en: string
  category: TopicCategory
}

export const MOVIES_TV_TOPICS: Topic[] = [
  { es: "Stranger Things", en: "Stranger Things", category: TopicCategory.MOVIES_TV },
  { es: "Breaking Bad", en: "Breaking Bad", category: TopicCategory.MOVIES_TV },
  { es: "Better Call Saul", en: "Better Call Saul", category: TopicCategory.MOVIES_TV },
  { es: "Friends", en: "Friends", category: TopicCategory.MOVIES_TV },
  { es: "The Office", en: "The Office", category: TopicCategory.MOVIES_TV },
  { es: "Juego de Tronos", en: "Game of Thrones", category: TopicCategory.MOVIES_TV },

  { es: "Series de los 90", en: "90s TV Shows", category: TopicCategory.MOVIES_TV },
  { es: "Series de los 2000", en: "2000s TV Shows", category: TopicCategory.MOVIES_TV },

  { es: "Películas de Disney", en: "Disney Movies", category: TopicCategory.MOVIES_TV },
  { es: "Películas de Pixar", en: "Pixar Movies", category: TopicCategory.MOVIES_TV },

  { es: "Películas clásicas", en: "Classic Movies", category: TopicCategory.MOVIES_TV },
  { es: "Películas ganadoras del Oscar", en: "Oscar-Winning Movies", category: TopicCategory.MOVIES_TV },

  { es: "Películas de ciencia ficción", en: "Science Fiction Movies", category: TopicCategory.MOVIES_TV },
  { es: "Películas de fantasía", en: "Fantasy Movies", category: TopicCategory.MOVIES_TV },
  { es: "Películas de terror", en: "Horror Movies", category: TopicCategory.MOVIES_TV },
  { es: "Comedias románticas", en: "Romantic Comedies", category: TopicCategory.MOVIES_TV },

  { es: "Star Wars", en: "Star Wars", category: TopicCategory.MOVIES_TV },
  { es: "Marvel Cinematic Universe", en: "Marvel Cinematic Universe", category: TopicCategory.MOVIES_TV },
  { es: "Harry Potter", en: "Harry Potter", category: TopicCategory.MOVIES_TV },
  { es: "El Señor de los Anillos", en: "Lord of the Rings", category: TopicCategory.MOVIES_TV },

  { es: "Directores famosos", en: "Famous Directors", category: TopicCategory.MOVIES_TV },
  { es: "Villanos del cine", en: "Movie Villains", category: TopicCategory.MOVIES_TV },
  { es: "Bandas sonoras", en: "Movie Soundtracks", category: TopicCategory.MOVIES_TV },
  { es: "Películas de los 90", en: "90s Movies", category: TopicCategory.MOVIES_TV },
  { es: "Películas de los 2000", en: "2000s Movies", category: TopicCategory.MOVIES_TV }
]

export const POP_CULTURE_TOPICS: Topic[] = [
  { es: "Star Wars", en: "Star Wars", category: TopicCategory.POP_CULTURE },
  { es: "Universo Marvel", en: "Marvel Cinematic Universe", category: TopicCategory.POP_CULTURE },
  { es: "DC Comics", en: "DC Comics", category: TopicCategory.POP_CULTURE },
  { es: "Harry Potter", en: "Harry Potter", category: TopicCategory.POP_CULTURE },
  { es: "El Señor de los Anillos", en: "Lord of the Rings", category: TopicCategory.POP_CULTURE },

  { es: "Batman", en: "Batman", category: TopicCategory.POP_CULTURE },
  { es: "Spider-Man", en: "Spider-Man", category: TopicCategory.POP_CULTURE },
  { es: "Los Vengadores", en: "The Avengers", category: TopicCategory.POP_CULTURE },
  { es: "Guardianes de la Galaxia", en: "Guardians of the Galaxy", category: TopicCategory.POP_CULTURE },

  { es: "Pokémon", en: "Pokemon", category: TopicCategory.POP_CULTURE },
  { es: "Dragon Ball", en: "Dragon Ball", category: TopicCategory.POP_CULTURE },
  { es: "Naruto", en: "Naruto", category: TopicCategory.POP_CULTURE },

  { es: "Los Simpsons", en: "The Simpsons", category: TopicCategory.POP_CULTURE },
  { es: "South Park", en: "South Park", category: TopicCategory.POP_CULTURE },

  { es: "Parques Jurásicos", en: "Jurassic Park", category: TopicCategory.POP_CULTURE },
  { es: "Indiana Jones", en: "Indiana Jones", category: TopicCategory.POP_CULTURE },

  { es: "James Bond", en: "James Bond", category: TopicCategory.POP_CULTURE },
  { es: "Misión Imposible", en: "Mission Impossible", category: TopicCategory.POP_CULTURE },

  // { es: "Influencers", en: "Internet Influencers", category: TopicCategory.POP_CULTURE },

  { es: "Villanos famosos", en: "Famous Villains", category: TopicCategory.POP_CULTURE },
  { es: "Superhéroes", en: "Superheroes", category: TopicCategory.POP_CULTURE },

  { es: "Cultura geek", en: "Geek Culture", category: TopicCategory.POP_CULTURE }
]

export const MUSIC_TOPICS: Topic[] = [
  { es: "Taylor Swift", en: "Taylor Swift", category: TopicCategory.MUSIC },
  { es: "Ariana Grande", en: "Ariana Grande", category: TopicCategory.MUSIC },
  { es: "Beyoncé", en: "Beyoncé", category: TopicCategory.MUSIC },
  { es: "Ed Sheeran", en: "Ed Sheeran", category: TopicCategory.MUSIC },
  { es: "Justin Bieber", en: "Justin Bieber", category: TopicCategory.MUSIC },
  { es: "Dua Lipa", en: "Dua Lipa", category: TopicCategory.MUSIC },
  { es: "Harry Styles", en: "Harry Styles", category: TopicCategory.MUSIC },
  { es: "BTS", en: "BTS", category: TopicCategory.MUSIC },
  { es: "Pink Floyd", en: "Pink Floyd", category: TopicCategory.MUSIC },
  { es: "The Beatles", en: "The Beatles", category: TopicCategory.MUSIC },
  { es: "Queen", en: "Queen", category: TopicCategory.MUSIC },
  { es: "Michael Jackson", en: "Michael Jackson", category: TopicCategory.MUSIC },
  { es: "Madonna", en: "Madonna", category: TopicCategory.MUSIC },
  { es: "Elvis Presley", en: "Elvis Presley", category: TopicCategory.MUSIC },
  { es: "Rihanna", en: "Rihanna", category: TopicCategory.MUSIC },
  { es: "Adele", en: "Adele", category: TopicCategory.MUSIC },
  { es: "Billie Eilish", en: "Billie Eilish", category: TopicCategory.MUSIC },
  { es: "Bruno Mars", en: "Bruno Mars", category: TopicCategory.MUSIC },
  { es: "Drake", en: "Drake", category: TopicCategory.MUSIC },
  { es: "Eminem", en: "Eminem", category: TopicCategory.MUSIC },
  { es: "Kendrick Lamar", en: "Kendrick Lamar", category: TopicCategory.MUSIC },
  { es: "Kanye West", en: "Kanye West", category: TopicCategory.MUSIC },
  { es: "Bad Bunny", en: "Bad Bunny", category: TopicCategory.MUSIC },
  { es: "J Balvin", en: "J Balvin", category: TopicCategory.MUSIC },
  { es: "Shakira", en: "Shakira", category: TopicCategory.MUSIC },
  { es: "Daddy Yankee", en: "Daddy Yankee", category: TopicCategory.MUSIC },
  { es: "Charly García", en: "Charly García", category: TopicCategory.MUSIC },
  { es: "Gustavo Cerati", en: "Gustavo Cerati", category: TopicCategory.MUSIC },
  { es: "Andrés Calamaro", en: "Andrés Calamaro", category: TopicCategory.MUSIC },
  { es: "Indio Solari", en: "Indio Solari", category: TopicCategory.MUSIC },
  { es: "Fito Páez", en: "Fito Páez", category: TopicCategory.MUSIC },

  { es: "Rock", en: "Rock Music", category: TopicCategory.MUSIC },
  { es: "Pop", en: "Pop Music", category: TopicCategory.MUSIC },
  { es: "Hip Hop", en: "Hip Hop", category: TopicCategory.MUSIC },
  { es: "Jazz", en: "Jazz Music", category: TopicCategory.MUSIC },
  { es: "Música clásica", en: "Classical Music", category: TopicCategory.MUSIC },

  { es: "Música de los 80", en: "80s Music", category: TopicCategory.MUSIC },
  { es: "Música de los 90", en: "90s Music", category: TopicCategory.MUSIC },
  { es: "Música de los 2000", en: "2000s Music", category: TopicCategory.MUSIC },

  { es: "K-Pop", en: "K-Pop", category: TopicCategory.MUSIC },
  { es: "Latin Pop", en: "Latin Pop", category: TopicCategory.MUSIC },
  { es: "Reggaetón", en: "Reggaeton", category: TopicCategory.MUSIC },

  { es: "Instrumentos musicales", en: "Musical Instruments", category: TopicCategory.MUSIC },
  { es: "Bandas famosas", en: "Famous Bands", category: TopicCategory.MUSIC },
  { es: "Cantantes famosos", en: "Famous Singers", category: TopicCategory.MUSIC },

  { es: "Bandas sonoras", en: "Movie Soundtracks", category: TopicCategory.MUSIC },
  { es: "Festivales de música", en: "Music Festivals", category: TopicCategory.MUSIC },

  { es: "Premios Grammy", en: "Grammy Awards", category: TopicCategory.MUSIC }
]

export const ARTS_AND_DESIGN_TOPICS: Topic[] = [
  { es: "Arte moderno", en: "Modern Art", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Arte del Renacimiento", en: "Renaissance Art", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Impresionismo", en: "Impressionism", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Surrealismo", en: "Surrealism", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Cubismo", en: "Cubism", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Pintores famosos", en: "Famous Painters", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Vincent van Gogh", en: "Vincent van Gogh", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Leonardo da Vinci", en: "Leonardo da Vinci", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Pablo Picasso", en: "Pablo Picasso", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Salvador Dalí", en: "Salvador Dali", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Claude Monet", en: "Claude Monet", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Rembrandt", en: "Rembrandt", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Obras de arte famosas", en: "Famous Paintings", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Esculturas famosas", en: "Famous Sculptures", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Museos famosos", en: "Famous Museums", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Diseño gráfico", en: "Graphic Design", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Tipografía", en: "Typography", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Logotipos famosos", en: "Famous Logos", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Figma", en: "Figma", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Fotografía", en: "Photography", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Arquitectura", en: "Architecture", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Arquitectos famosos", en: "Famous Architects", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Diseñadores de moda", en: "Fashion Designers", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Movimientos artísticos", en: "Art Movements", category: TopicCategory.ARTS_AND_DESIGN },

  { es: "Arte contemporáneo", en: "Contemporary Art", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Ilustración", en: "Illustration", category: TopicCategory.ARTS_AND_DESIGN }
]

export const HISTORY_TOPICS: Topic[] = [
  { es: "Civilizaciones antiguas", en: "Ancient Civilizations", category: TopicCategory.HISTORY },
  { es: "Antiguo Egipto", en: "Ancient Egypt", category: TopicCategory.HISTORY },
  { es: "Antigua Grecia", en: "Ancient Greece", category: TopicCategory.HISTORY },
  { es: "Imperio romano", en: "Roman Empire", category: TopicCategory.HISTORY },

  { es: "Edad Media", en: "Middle Ages", category: TopicCategory.HISTORY },
  { es: "Vikingos", en: "Vikings", category: TopicCategory.HISTORY },

  { es: "Imperios antiguos", en: "Ancient Empires", category: TopicCategory.HISTORY },
  { es: "Imperio británico", en: "British Empire", category: TopicCategory.HISTORY },

  { es: "Revolución francesa", en: "French Revolution", category: TopicCategory.HISTORY },
  { es: "Revolución americana", en: "American Revolution", category: TopicCategory.HISTORY },
  { es: "Revolución industrial", en: "Industrial Revolution", category: TopicCategory.HISTORY },

  { es: "Primera Guerra Mundial", en: "World War I", category: TopicCategory.HISTORY },
  { es: "Segunda Guerra Mundial", en: "World War II", category: TopicCategory.HISTORY },
  { es: "Guerras mundiales", en: "World Wars", category: TopicCategory.HISTORY },
  { es: "Guerra fría", en: "Cold War", category: TopicCategory.HISTORY },

  { es: "Historia de América Latina", en: "Latin American History", category: TopicCategory.HISTORY },

  { es: "Exploradores famosos", en: "Famous Explorers", category: TopicCategory.HISTORY },
  { es: "Reyes y reinas", en: "Kings and Queens", category: TopicCategory.HISTORY },
  { es: "Líderes históricos", en: "Historical Leaders", category: TopicCategory.HISTORY },

  { es: "Historia de China", en: "Chinese History", category: TopicCategory.HISTORY },
  { es: "Historia de Japón", en: "Japanese History", category: TopicCategory.HISTORY },

  { es: "Imperio otomano", en: "Ottoman Empire", category: TopicCategory.HISTORY },
  { es: "Imperio mongol", en: "Mongol Empire", category: TopicCategory.HISTORY },

  { es: "Tratados históricos", en: "Historic Treaties", category: TopicCategory.HISTORY }
]

export const PHILOSOPHY_TOPICS: Topic[] = [
  { es: "Filosofía", en: "Philosophy", category: TopicCategory.PHILOSOPHY },
  { es: "Ética", en: "Ethics", category: TopicCategory.PHILOSOPHY },
  { es: "Lógica", en: "Logic", category: TopicCategory.PHILOSOPHY },

  { es: "Sócrates", en: "Socrates", category: TopicCategory.PHILOSOPHY },
  { es: "Platón", en: "Plato", category: TopicCategory.PHILOSOPHY },
  { es: "Aristóteles", en: "Aristotle", category: TopicCategory.PHILOSOPHY },

  { es: "Immanuel Kant", en: "Immanuel Kant", category: TopicCategory.PHILOSOPHY },
  { es: "Friedrich Nietzsche", en: "Friedrich Nietzsche", category: TopicCategory.PHILOSOPHY },
  { es: "René Descartes", en: "René Descartes", category: TopicCategory.PHILOSOPHY },

  { es: "Existencialismo", en: "Existentialism", category: TopicCategory.PHILOSOPHY },
  { es: "Estoicismo", en: "Stoicism", category: TopicCategory.PHILOSOPHY },
  { es: "Empirismo", en: "Empiricism", category: TopicCategory.PHILOSOPHY },
  { es: "Racionalismo", en: "Rationalism", category: TopicCategory.PHILOSOPHY },

  { es: "Filosofía antigua", en: "Ancient Philosophy", category: TopicCategory.PHILOSOPHY },
  { es: "Filosofía moderna", en: "Modern Philosophy", category: TopicCategory.PHILOSOPHY },


  { es: "Filosofía política", en: "Political Philosophy", category: TopicCategory.PHILOSOPHY },
  { es: "Filosofía de la mente", en: "Philosophy of Mind", category: TopicCategory.PHILOSOPHY },

  { es: "Utilitarismo", en: "Utilitarianism", category: TopicCategory.PHILOSOPHY },
  { es: "Nihilismo", en: "Nihilism", category: TopicCategory.PHILOSOPHY },
  { es: "Humanismo", en: "Humanism", category: TopicCategory.PHILOSOPHY }
]

export const PSYCHOLOGY_AND_SOCIETY_TOPICS: Topic[] = [
  { es: "Psicología", en: "Psychology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  { es: "Sociología", en: "Sociology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Comportamiento humano", en: "Human Behavior", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },

  // { es: "Personalidad", en: "Personality", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Memoria", en: "Memory", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Inteligencia", en: "Intelligence", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },

  // { es: "Sesgos cognitivos", en: "Cognitive Biases", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Lenguaje corporal", en: "Body Language", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Motivación", en: "Motivation", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Felicidad", en: "Happiness", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },

  { es: "Psicología social", en: "Social Psychology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  { es: "Comportamiento grupal", en: "Group Behavior", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },

  // { es: "Normas sociales", en: "Social Norms", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Opinión pública", en: "Public Opinion", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  { es: "Movimientos sociales", en: "Social Movements", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Identidad cultural", en: "Cultural Identity", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },

  { es: "Sigmund Freud", en: "Sigmund Freud", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Carl Jung", en: "Carl Jung", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "B. F. Skinner", en: "B. F. Skinner", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },

  // { es: "Psicología infantil", en: "Child Psychology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Psicología del aprendizaje", en: "Learning Psychology", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY },
  // { es: "Comportamiento social", en: "Social Behavior", category: TopicCategory.PSYCHOLOGY_AND_SOCIETY }
]

export const SCIENCE_TOPICS: Topic[] = [
  { es: "Física", en: "Physics", category: TopicCategory.SCIENCE },
  { es: "Química", en: "Chemistry", category: TopicCategory.SCIENCE },
  { es: "Biología", en: "Biology", category: TopicCategory.SCIENCE },

  { es: "Descubrimientos científicos", en: "Scientific Discoveries", category: TopicCategory.SCIENCE },
  { es: "Experimentos famosos", en: "Famous Experiments", category: TopicCategory.SCIENCE },
  { es: "Leyes científicas", en: "Scientific Laws", category: TopicCategory.SCIENCE },

  { es: "Cuerpo humano", en: "Human Body", category: TopicCategory.SCIENCE },
  { es: "Genética", en: "Genetics", category: TopicCategory.SCIENCE },
  { es: "Neurociencia", en: "Neuroscience", category: TopicCategory.SCIENCE },
  { es: "Medicina", en: "Medicine", category: TopicCategory.SCIENCE },

  { es: "Átomos", en: "Atoms", category: TopicCategory.SCIENCE },
  { es: "Elementos químicos", en: "Chemical Elements", category: TopicCategory.SCIENCE },
  { es: "Tabla periódica", en: "Periodic Table", category: TopicCategory.SCIENCE },

  // { es: "Energía", en: "Energy", category: TopicCategory.SCIENCE },
  // { es: "Electricidad", en: "Electricity", category: TopicCategory.SCIENCE },

  { es: "Evolución", en: "Evolution", category: TopicCategory.SCIENCE },
  // { es: "ADN", en: "DNA", category: TopicCategory.SCIENCE },
  // { es: "Células", en: "Cells", category: TopicCategory.SCIENCE },

  { es: "Albert Einstein", en: "Albert Einstein", category: TopicCategory.SCIENCE },
  { es: "Isaac Newton", en: "Isaac Newton", category: TopicCategory.SCIENCE },
  { es: "Marie Curie", en: "Marie Curie", category: TopicCategory.SCIENCE },
  { es: "Charles Darwin", en: "Charles Darwin", category: TopicCategory.SCIENCE },

  // { es: "Método científico", en: "Scientific Method", category: TopicCategory.SCIENCE },
  // { es: "Laboratorios", en: "Scientific Laboratories", category: TopicCategory.SCIENCE },

  { es: "Premios Nobel", en: "Nobel Prize", category: TopicCategory.SCIENCE }
]

export const SPACE_TOPICS: Topic[] = [
  { es: "Astronomía", en: "Astronomy", category: TopicCategory.SPACE },
  { es: "Sistema solar", en: "Solar System", category: TopicCategory.SPACE },
  { es: "Planetas", en: "Planets", category: TopicCategory.SPACE },

  { es: "El universo", en: "Universe", category: TopicCategory.SPACE },
  { es: "Galaxias", en: "Galaxies", category: TopicCategory.SPACE },
  { es: "Estrellas", en: "Stars", category: TopicCategory.SPACE },

  // { es: "Agujeros negros", en: "Black Holes", category: TopicCategory.SPACE },
  // { es: "Nebulosas", en: "Nebulae", category: TopicCategory.SPACE },

  { es: "Exploración espacial", en: "Space Exploration", category: TopicCategory.SPACE },
  { es: "Misiones espaciales", en: "Space Missions", category: TopicCategory.SPACE },

  { es: "Cohetes", en: "Rockets", category: TopicCategory.SPACE },
  { es: "Satélites", en: "Satellites", category: TopicCategory.SPACE },

  { es: "NASA", en: "NASA", category: TopicCategory.SPACE },
  { es: "SpaceX", en: "SpaceX", category: TopicCategory.SPACE },

  { es: "Apolo 11", en: "Apollo 11", category: TopicCategory.SPACE },
  { es: "Estación Espacial Internacional", en: "International Space Station", category: TopicCategory.SPACE },

  // { es: "Astronautas", en: "Astronauts", category: TopicCategory.SPACE },
  { es: "Vida en el espacio", en: "Life in Space", category: TopicCategory.SPACE },

  // { es: "Exoplanetas", en: "Exoplanets", category: TopicCategory.SPACE },
  { es: "Telescopios espaciales", en: "Space Telescopes", category: TopicCategory.SPACE },

  { es: "Vía Láctea", en: "Milky Way", category: TopicCategory.SPACE },
  { es: "Marte", en: "Mars", category: TopicCategory.SPACE },
  { es: "La Luna", en: "The Moon", category: TopicCategory.SPACE },
  { es: "Saturno", en: "Saturn", category: TopicCategory.SPACE }
]


export const TECHNOLOGY_AND_ENGINEERING_TOPICS: Topic[] = [
  { es: "Inteligencia artificial", en: "Artificial Intelligence", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Robótica", en: "Robotics", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Ciencias de la computación", en: "Computer Science", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Desarrollo web", en: "Web Development", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Historia de internet", en: "Internet History", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  // { es: "Tecnología del futuro", en: "Future Technology", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  // { es: "Ética tecnológica", en: "Tech Ethics", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Computadoras", en: "Computers", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Software", en: "Software", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Hardware", en: "Hardware", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Smartphones", en: "Smartphones", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Videojuegos", en: "Video Games", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Javascript", en: "Javascript", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Python", en: "Python", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "C++", en: "C++", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "HTML", en: "HTML", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "CSS", en: "CSS", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Internet", en: "Internet", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  // { es: "Empresas tecnológicas", en: "Tech Companies", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  // { es: "Startups", en: "Startups", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Redes sociales", en: "Social Media", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Ciberseguridad", en: "Cybersecurity", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Blockchain", en: "Blockchain", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Realidad virtual", en: "Virtual Reality", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Realidad aumentada", en: "Augmented Reality", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  // { es: "Robots", en: "Robots", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  // { es: "Drones", en: "Drones", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  { es: "Inventos tecnológicos", en: "Tech Inventions", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Inventores famosos", en: "Famous Inventors", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },

  // { es: "Big Data", en: "Big Data", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  // { es: "Computación en la nube", en: "Cloud Computing", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING }
]

export const NATURE_AND_ANIMALS_TOPICS: Topic[] = [
  { es: "Maravillas naturales", en: "Natural Wonders", category: TopicCategory.NATURE_AND_ANIMALS },
  // { es: "Parques nacionales", en: "National Parks", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Vida salvaje", en: "Wildlife", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Especies en peligro", en: "Endangered Species", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Ecosistemas", en: "Ecosystems", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Biodiversidad", en: "Biodiversity", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Mamíferos", en: "Mammals", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Aves", en: "Birds", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Reptiles", en: "Reptiles", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Anfibios", en: "Amphibians", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Dinosaurios", en: "Dinosaurs", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Animales marinos", en: "Marine Animals", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Océanos", en: "Oceans", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Selvas tropicales", en: "Rainforests", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Desiertos", en: "Deserts", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Montañas", en: "Mountains", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Ríos", en: "Rivers", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Clima", en: "Climate", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Cambio climático", en: "Climate Change", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Insectos", en: "Insects", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Depredadores", en: "Predators", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Animales en peligro", en: "Endangered Animals", category: TopicCategory.NATURE_AND_ANIMALS },
  // { es: "Conservación", en: "Conservation", category: TopicCategory.NATURE_AND_ANIMALS },

  { es: "Árboles", en: "Trees", category: TopicCategory.NATURE_AND_ANIMALS },
  { es: "Plantas", en: "Plants", category: TopicCategory.NATURE_AND_ANIMALS }
]

export const GEOGRAPHY_TOPICS: Topic[] = [
  { es: "Capitales del mundo", en: "World Capitals", category: TopicCategory.GEOGRAPHY },
  { es: "Países del mundo", en: "Countries of the World", category: TopicCategory.GEOGRAPHY },
  { es: "Banderas del mundo", en: "Flags of the World", category: TopicCategory.GEOGRAPHY },

  { es: "Continentes", en: "Continents", category: TopicCategory.GEOGRAPHY },
  { es: "Océanos", en: "Oceans", category: TopicCategory.GEOGRAPHY },
  { es: "Mares", en: "Seas", category: TopicCategory.GEOGRAPHY },

  { es: "Montañas", en: "Mountains", category: TopicCategory.GEOGRAPHY },
  { es: "Ríos", en: "Rivers", category: TopicCategory.GEOGRAPHY },
  { es: "Lagos", en: "Lakes", category: TopicCategory.GEOGRAPHY },

  { es: "Desiertos", en: "Deserts", category: TopicCategory.GEOGRAPHY },
  { es: "Islas", en: "Islands", category: TopicCategory.GEOGRAPHY },

  { es: "Ciudades del mundo", en: "World Cities", category: TopicCategory.GEOGRAPHY },
  { es: "Mapas del mundo", en: "World Maps", category: TopicCategory.GEOGRAPHY },

  { es: "Geografía de Europa", en: "Europe Geography", category: TopicCategory.GEOGRAPHY },
  { es: "Geografía de Asia", en: "Asia Geography", category: TopicCategory.GEOGRAPHY },
  { es: "Geografía de África", en: "Africa Geography", category: TopicCategory.GEOGRAPHY },
  { es: "Geografía de América", en: "Americas Geography", category: TopicCategory.GEOGRAPHY },

  // { es: "Cordilleras", en: "Mountain Ranges", category: TopicCategory.GEOGRAPHY },
  // { es: "Volcanes", en: "Volcanoes", category: TopicCategory.GEOGRAPHY },

  { es: "Regiones del mundo", en: "World Regions", category: TopicCategory.GEOGRAPHY },
  // { es: "Fronteras internacionales", en: "International Borders", category: TopicCategory.GEOGRAPHY },

  // { es: "Parques nacionales", en: "National Parks", category: TopicCategory.GEOGRAPHY },
  { es: "Patrimonio mundial", en: "World Heritage Sites", category: TopicCategory.GEOGRAPHY },

  // { es: "Geografía física", en: "Physical Geography", category: TopicCategory.GEOGRAPHY },
  // { es: "Geografía humana", en: "Human Geography", category: TopicCategory.GEOGRAPHY }
]

export const SPORTS_TOPICS: Topic[] = [
  { es: "Fútbol", en: "Soccer", category: TopicCategory.SPORTS },
  { es: "Baloncesto", en: "Basketball", category: TopicCategory.SPORTS },
  { es: "Tenis", en: "Tennis", category: TopicCategory.SPORTS },

  { es: "Juegos Olímpicos", en: "Olympic Games", category: TopicCategory.SPORTS },
  { es: "Copa del Mundo", en: "World Cup", category: TopicCategory.SPORTS },
  { es: "Champions League", en: "Champions League", category: TopicCategory.SPORTS },

  { es: "NBA", en: "NBA", category: TopicCategory.SPORTS },

  { es: "Lionel Messi", en: "Lionel Messi", category: TopicCategory.SPORTS },
  { es: "Cristiano Ronaldo", en: "Cristiano Ronaldo", category: TopicCategory.SPORTS },
  { es: "LeBron James", en: "LeBron James", category: TopicCategory.SPORTS },
  { es: "Michael Jordan", en: "Michael Jordan", category: TopicCategory.SPORTS },

  { es: "Real Madrid", en: "Real Madrid", category: TopicCategory.SPORTS },
  { es: "FC Barcelona", en: "FC Barcelona", category: TopicCategory.SPORTS },
  { es: "Manchester United", en: "Manchester United", category: TopicCategory.SPORTS },
  { es: "Liverpool", en: "Liverpool", category: TopicCategory.SPORTS },
  { es: "Boca Juniors", en: "Boca Juniors", category: TopicCategory.SPORTS },
  { es: "River Plate", en: "River Plate", category: TopicCategory.SPORTS },

  { es: "Golf", en: "Golf", category: TopicCategory.SPORTS },
  { es: "Béisbol", en: "Baseball", category: TopicCategory.SPORTS },
  { es: "Cricket", en: "Cricket", category: TopicCategory.SPORTS },
  { es: "Rugby", en: "Rugby", category: TopicCategory.SPORTS },

  { es: "Fórmula 1", en: "Formula 1", category: TopicCategory.SPORTS },
  { es: "MotoGP", en: "MotoGP", category: TopicCategory.SPORTS },

  { es: "Atletismo", en: "Athletics", category: TopicCategory.SPORTS },
  { es: "Natación", en: "Swimming", category: TopicCategory.SPORTS },

  { es: "Equipos deportivos", en: "Sports Teams", category: TopicCategory.SPORTS },
  { es: "Estadios famosos", en: "Famous Stadiums", category: TopicCategory.SPORTS },

  { es: "Récords deportivos", en: "Sports Records", category: TopicCategory.SPORTS },
  { es: "Grand Slam", en: "Grand Slam", category: TopicCategory.SPORTS }
]

export const FOOD_AND_DRINK_TOPICS: Topic[] = [
  { es: "Cocinas del mundo", en: "World Cuisines", category: TopicCategory.FOOD_AND_DRINK },

  { es: "Comida italiana", en: "Italian Food", category: TopicCategory.FOOD_AND_DRINK },
  { es: "Comida mexicana", en: "Mexican Food", category: TopicCategory.FOOD_AND_DRINK },
  { es: "Comida japonesa", en: "Japanese Food", category: TopicCategory.FOOD_AND_DRINK },
  { es: "Comida china", en: "Chinese Food", category: TopicCategory.FOOD_AND_DRINK },

  { es: "Comida callejera", en: "Street Food", category: TopicCategory.FOOD_AND_DRINK },
  { es: "Postres", en: "Desserts", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Pasta", en: "Pasta", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Pizza", en: "Pizza", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Hamburguesas", en: "Burgers", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Sushi", en: "Sushi", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Chocolate", en: "Chocolate", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Helado", en: "Ice Cream", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Especias y hierbas", en: "Spices and Herbs", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Bebidas", en: "Beverages", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Café", en: "Coffee", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Té", en: "Tea", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Vino", en: "Wine", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Cerveza", en: "Beer", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Frutas", en: "Fruits", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Verduras", en: "Vegetables", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Quesos", en: "Cheese", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Pan", en: "Bread", category: TopicCategory.FOOD_AND_DRINK },

  // { es: "Desayunos", en: "Breakfast Foods", category: TopicCategory.FOOD_AND_DRINK },
  // { es: "Comida rápida", en: "Fast Food", category: TopicCategory.FOOD_AND_DRINK }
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

export const LOGIN_INFO_MODAL_TOPICS: Topic[] = [
  { es: "Breaking Bad", en: "Breaking Bad", category: TopicCategory.MOVIES_TV },
  { es: "Arte moderno", en: "Modern Art", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Michael Jordan", en: "Michael Jordan", category: TopicCategory.SPORTS },
  { es: "Vincent van Gogh", en: "Vincent van Gogh", category: TopicCategory.ARTS_AND_DESIGN },
  { es: "Juego de Tronos", en: "Game of Thrones", category: TopicCategory.MOVIES_TV },
  { es: "LeBron James", en: "LeBron James", category: TopicCategory.SPORTS },
  { es: "The Beatles", en: "The Beatles", category: TopicCategory.MUSIC },
  { es: "Biología", en: "Biology", category: TopicCategory.SCIENCE },
  { es: "Harry Potter", en: "Harry Potter", category: TopicCategory.POP_CULTURE },
  { es: "Cristiano Ronaldo", en: "Cristiano Ronaldo", category: TopicCategory.SPORTS },
  { es: "Michael Jackson", en: "Michael Jackson", category: TopicCategory.MUSIC },
  { es: "Antigua Grecia", en: "Ancient Greece", category: TopicCategory.HISTORY },
  { es: "Revolución francesa", en: "French Revolution", category: TopicCategory.HISTORY },
  { es: "Astronomía", en: "Astronomy", category: TopicCategory.SPACE },
  { es: "Javascript", en: "Javascript", category: TopicCategory.TECHNOLOGY_AND_ENGINEERING },
  { es: "Ciudades del mundo", en: "World Cities", category: TopicCategory.GEOGRAPHY },
  { es: "Lionel Messi", en: "Lionel Messi", category: TopicCategory.SPORTS },

]