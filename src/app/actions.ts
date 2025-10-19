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
    if (!response || !response.songMatches) {
        throw new Error('AI failed to return valid suggestions.');
    }
    return response;
  } catch (error) {
    console.error('Error getting song suggestions from AI:', error);
    // Re-throwing a generic error to not expose internal details to the client
    throw new Error('An unexpected error occurred while identifying the song.');
  }
}
