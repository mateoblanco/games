import { CrosswordLogic } from '../_server/logic/crossword/crosswordLogic';
import { Difficulty } from '../_server/logic/types';

export async function POST(req: Request) {
  try {
    const { topic, difficulty, locale, isMobile } = await req.json();

    if (!topic || typeof topic !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Topic is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    if (!difficulty || typeof difficulty !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Difficulty is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    if (!locale || typeof locale !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Locale is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    const crossword = await CrosswordLogic.getThemedCrossword(topic, difficulty as Difficulty, locale, isMobile as boolean);

    return new Response(JSON.stringify(crossword), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error generating crossword:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to generate crossword',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}
