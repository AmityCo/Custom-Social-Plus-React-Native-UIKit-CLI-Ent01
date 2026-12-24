import { createHashtagRegex } from '../../../../core/utils/hashtag';

export type HashtagPart = {
  text: string;
  isHashtag: boolean;
};

/**
 * Splits text into the post's saved hashtags and everything between them.
 * Like the web, a #word that wasn't saved with the post stays plain text, and
 * case counts: to the server, #Happy and #happy are two different hashtags.
 */
export function splitByHashtag(
  text: string,
  hashtags: string[] = []
): HashtagPart[] {
  if (!text || hashtags.length === 0) return [{ text, isHashtag: false }];

  const savedTags = new Set(hashtags);
  const parts: HashtagPart[] = [];
  let position = 0;

  for (const match of text.matchAll(createHashtagRegex())) {
    if (!savedTags.has(match[1])) continue;
    if (match.index > position) {
      parts.push({ text: text.slice(position, match.index), isHashtag: false });
    }
    parts.push({ text: match[0], isHashtag: true });
    position = match.index + match[0].length;
  }
  if (position < text.length) {
    parts.push({ text: text.slice(position), isHashtag: false });
  }
  return parts;
}
