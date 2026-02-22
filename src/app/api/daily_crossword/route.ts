import { CrosswordLogic } from '../_server/logic/crossword/crosswordLogic';

export async function POST(req: Request) {
  try {
    const { locale, isMobile } = await req.json();

    if (!locale || typeof locale !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Locale is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    const crossword = await CrosswordLogic.getDailyCrossword(locale, isMobile as boolean);
    const safeCrossword = crossword ?? {
      grid: [],
      annotations: [],
      puzzleDensity: 0,
      placementStats: {
        placedCount: 0,
        placedThemeCount: 0,
        placedFillCount: 0,
        themeRatio: 1,
        targetReached: false,
        phaseReached: 'core',
        attempts: 0,
        elapsedMs: 0,
        deadlineHit: false,
      },
    };

    return new Response(JSON.stringify(safeCrossword), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error generating crossword :', error);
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
