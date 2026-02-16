import { TriviaLogic } from '../_server/logic/trivia/triviaLogic';
import { Difficulty } from '../_server/logic/types';

export async function POST(req: Request) {
  try {
    const { topic, difficulty, locale } = await req.json();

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

    const trivia = await TriviaLogic.getThemedTrivia(topic, difficulty as Difficulty, locale);

    return new Response(JSON.stringify(trivia), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error generating trivia:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to generate trivia',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}
