import { CrosswordsLogic } from '../_server/logic/crosswordsLogic';

export async function POST(req: Request) {
  try {
    const { topic } = await req.json();

    if (!topic || typeof topic !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Topic is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    const crossword = await CrosswordsLogic.getThemedCrossword(topic);

    return new Response(JSON.stringify(crossword), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error generating crossword (v2):', error);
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
