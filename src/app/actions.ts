'use server';

import {
  suggestSongMatches,
  type SuggestSongMatchesOutput,
} from '@/ai/flows/suggest-song-matches';

export async function getSongSuggestions(
  tapPattern: string
): Promise<SuggestSongMatchesOutput> {
  if (!tapPattern) {
    throw new Error('Tap pattern cannot be empty.');
  }

  try {
    const response = await suggestSongMatches({ tapPattern });
    // The AI can sometimes return an empty response or not follow the schema.
    // We need to validate that the response has the expected structure.
    if (!response || !Array.isArray(response.songMatches)) {
        throw new Error('AI returned an invalid or empty response.');
    }
    return response;
  } catch (error) {
    console.error('Error getting song suggestions from AI:', error);
    // Re-throwing a generic error to not expose internal details to the client
    throw new Error('An unexpected error occurred while identifying the song.');
  }
}
