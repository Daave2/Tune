'use server';

/**
 * @fileOverview A song suggestion AI agent based on rhythmic tap patterns.
 *
 * - suggestSongMatches - A function that suggests song matches based on tap patterns.
 * - SuggestSongMatchesInput - The input type for the suggestSongMatches function.
 * - SuggestSongMatchesOutput - The return type for the suggestSongMatches function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestSongMatchesInputSchema = z.object({
  tapPattern: z
    .string()
    .describe(
      'A string representing the tap pattern. For example, a sequence of numbers representing time intervals between taps.'
    ),
  desiredGenre: z
    .string()
    .optional()
    .describe('The desired music genre for the suggested songs.'),
});

export type SuggestSongMatchesInput = z.infer<typeof SuggestSongMatchesInputSchema>;

const SuggestSongMatchesOutputSchema = z.object({
  songMatches: z
    .array(z.string())
    .describe('A list of potential song matches based on the tap pattern.'),
  reasoning: z.string().optional().describe('The AI reasoning for the suggestions.'),
});

export type SuggestSongMatchesOutput = z.infer<typeof SuggestSongMatchesOutputSchema>;

export async function suggestSongMatches(
  input: SuggestSongMatchesInput
): Promise<SuggestSongMatchesOutput> {
  return suggestSongMatchesFlow(input);
}

const suggestSongMatchesPrompt = ai.definePrompt({
  name: 'suggestSongMatchesPrompt',
  input: {schema: SuggestSongMatchesInputSchema},
  output: {schema: SuggestSongMatchesOutputSchema},
  prompt: `You are a music expert. Given a tap pattern, suggest a list of possible song matches.

Tap Pattern: {{{tapPattern}}}

{{#if desiredGenre}}
The user is looking for songs in the {{{desiredGenre}}} genre.
{{/if}}

Suggest a list of song matches. Be as accurate as possible.

Format your response as a JSON object with a 'songMatches' array of song titles and a 'reasoning' field explaining your choices.
`,
});

const suggestSongMatchesFlow = ai.defineFlow(
  {
    name: 'suggestSongMatchesFlow',
    inputSchema: SuggestSongMatchesInputSchema,
    outputSchema: SuggestSongMatchesOutputSchema,
  },
  async input => {
    const {output} = await suggestSongMatchesPrompt(input);
    return output!;
  }
);
