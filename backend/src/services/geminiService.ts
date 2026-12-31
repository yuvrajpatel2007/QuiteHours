import { GoogleGenAI } from '@google/genai';
import type {
  ActivityType,
  PlaceCategory,
  PlaceReview,
  PlaceSearchParams,
  QuietnessLevel,
} from '@quitehours/shared';
import { env } from '../config/env.js';

export function isGeminiConfigured(): boolean {
  return Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 10);
}

function deterministicParseQuery(rawQuery: string): PlaceSearchParams {
  const q = rawQuery.toLowerCase();
  let category: PlaceCategory | undefined;
  let quietness: QuietnessLevel | undefined;
  let activity: ActivityType | undefined;

  if (q.includes('cafe') || q.includes('coffee')) category = 'cafe';
  else if (q.includes('library')) category = 'library';
  else if (q.includes('park') || q.includes('garden')) category = 'park';
  else if (q.includes('restaurant') || q.includes('dinner')) category = 'restaurant';
  else if (q.includes('study')) category = 'study_space';

  if (q.includes('very quiet') || q.includes('silent')) quietness = 'very_quiet';
  else if (q.includes('peaceful') || q.includes('calm') || q.includes('quiet')) {
    quietness = 'peaceful';
  } else if (q.includes('lively') || q.includes('bustling')) {
    quietness = 'lively';
  } else if (q.includes('moderate')) {
    quietness = 'moderate';
  }

  if (q.includes('study')) activity = 'studying';
  else if (q.includes('work') || q.includes('laptop')) activity = 'working';
  else if (q.includes('read') || q.includes('book')) activity = 'reading';
  else if (q.includes('relax')) activity = 'relaxing';
  else if (q.includes('alone')) activity = 'alone_time';
  else if (q.includes('friend')) activity = 'meeting_friends';
  else if (q.includes('date') || q.includes('romantic')) activity = 'dating';
  else if (q.includes('family') || q.includes('kid')) activity = 'family_outings';
  else if (q.includes('walk') || q.includes('nature')) activity = 'nature_walks';

  return {
    query: rawQuery,
    category,
    quietness,
    activity,
  };
}

export async function parseNaturalLanguageSearch(
  rawQuery: string
): Promise<{
  filters: PlaceSearchParams;
  explanation: string;
  aiPowered: boolean;
}> {
  if (!isGeminiConfigured()) {
    const fallback = deterministicParseQuery(rawQuery);
    return {
      filters: fallback,
      explanation:
        'Parsed using built-in keyword matching (set GEMINI_API_KEY in .env to enable Gemini AI query understanding).',
      aiPowered: false,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    const prompt = `You are a search filter parser for QuiteHours, a quiet-place discovery app.
Convert the user's request into JSON with ONLY these optional fields:
- "query": concise place search text (string)
- "category": one of ["cafe","restaurant","park","library","study_space","shopping","public_space","other"]
- "quietness": one of ["very_quiet","peaceful","moderate","lively"]
- "activity": one of ["studying","working","reading","relaxing","alone_time","meeting_friends","dating","family_outings","nature_walks"]
- "openNow": boolean
- "explanation": 1 short sentence explaining the interpreted filters.

NEVER invent any business names, addresses, or ratings.
User request: ${JSON.stringify(rawQuery)}
Respond with valid JSON only.`;

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text ?? '{}';
    const parsed = JSON.parse(text) as Partial<PlaceSearchParams> & {
      explanation?: string;
    };

    return {
      filters: {
        query: parsed.query || rawQuery,
        category: parsed.category,
        quietness: parsed.quietness,
        activity: parsed.activity,
        openNow: parsed.openNow,
      },
      explanation:
        parsed.explanation ?? 'Interpreted your request into structured filters.',
      aiPowered: true,
    };
  } catch {
    const fallback = deterministicParseQuery(rawQuery);
    return {
      filters: fallback,
      explanation:
        'Used fallback keyword matching because Gemini AI was temporarily unavailable.',
      aiPowered: false,
    };
  }
}

export async function summarizePlaceReviews(
  placeName: string,
  reviews: Pick<PlaceReview, 'authorName' | 'rating' | 'text'>[]
): Promise<{ summary: string; aiPowered: boolean }> {
  if (!isGeminiConfigured()) {
    return {
      summary:
        'AI review summaries require GEMINI_API_KEY in the backend .env file.',
      aiPowered: false,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    const formattedReviews = reviews
      .map((r, i) => `Review ${i + 1} (${r.rating}/5): ${r.text}`)
      .join('\n');

    const prompt = `Summarize the following genuine user reviews for "${placeName}" in 2-3 concise sentences.
Focus on atmosphere, noise level, seating, and suitability for quiet activities.
Only state facts present in the reviews below; never invent details.

${formattedReviews}`;

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
    });

    return {
      summary: response.text?.trim() || 'No summary could be generated.',
      aiPowered: true,
    };
  } catch {
    return {
      summary: 'Could not summarize reviews right now. Please try again later.',
      aiPowered: false,
    };
  }
}
