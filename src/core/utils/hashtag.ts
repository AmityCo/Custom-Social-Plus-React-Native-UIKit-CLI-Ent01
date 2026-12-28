import { createUrlRegex, MAX_HASHTAGS } from '../constants';

/**
 * The web UIKit's hashtag pattern: up to 100 letters, digits, marks (Thai
 * vowels, for one) and underscores, not glued to the end of another word.
 *
 * A new instance each time, as with createUrlRegex: a shared /g regex keeps its
 * position between exec() loops.
 */
export const createHashtagRegex = () =>
  /(?<![\p{L}\p{N}\p{M}_#])#([\p{L}\p{N}\p{M}_]{1,100})/gu;

/** Finds the hashtags in a text, in order. A `#` inside a link is not one. */
export function extractHashtags(
  text: string,
  limit: number = MAX_HASHTAGS
): Amity.Hashtag[] {
  if (!text) return [];

  const links = [...text.matchAll(createUrlRegex())].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));

  return [...text.matchAll(createHashtagRegex())]
    .filter(
      ({ index }) =>
        !links.some(({ start, end }) => index >= start && index < end)
    )
    .slice(0, limit)
    .map((match) => ({
      text: match[1],
      index: match.index,
      // Includes the #.
      length: match[0].length,
    }));
}

/** The tag names to save on a post, without repeats. The server searches these. */
export const getHashtagTexts = (hashtags: Amity.Hashtag[]): string[] => [
  ...new Set(hashtags.map(({ text }) => text)),
];

/**
 * The tag names in a post's text, without repeats. Read from the text, not from
 * `post.hashtags`: posts made by older apps, or through the API, often have none
 * saved.
 */
export const getTextHashtags = (text?: string): string[] =>
  getHashtagTexts(extractHashtags(text ?? '', Infinity));

/**
 * How well a text answers a "#tag" search, ignoring case: 'exact' when it has
 * that hashtag, 'prefix' when it only has longer ones (#Sydney finds
 * #SydneyEats), null when it has neither.
 */
export function matchHashtag(
  text: string | undefined,
  keyword: string
): 'exact' | 'prefix' | null {
  const term = keyword.trim().replace(/^#/, '').toLowerCase();
  if (!term) return null;

  const tags = getTextHashtags(text).map((tag) => tag.toLowerCase());
  if (tags.includes(term)) return 'exact';
  return tags.some((tag) => tag.startsWith(term)) ? 'prefix' : null;
}
