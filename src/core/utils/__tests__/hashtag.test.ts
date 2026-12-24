import { extractHashtags, getHashtagTexts, getPostHashtags } from '../hashtag';

const tags = (text: string) => extractHashtags(text).map((tag) => tag.text);

describe('extractHashtags', () => {
  it('returns each tag without its #, with the position of the #', () => {
    expect(extractHashtags('Hi #happy day')).toEqual([
      { text: 'happy', index: 3, length: 6 },
    ]);
  });

  it('returns nothing for text without hashtags', () => {
    expect(extractHashtags('')).toEqual([]);
    expect(extractHashtags('no tags, # alone or C# here')).toEqual([]);
  });

  it('ends a tag at punctuation, a space or a line break', () => {
    expect(tags('#one, #two.\n#three! (#four)')).toEqual([
      'one',
      'two',
      'three',
      'four',
    ]);
  });

  it('accepts Thai, digits and underscores', () => {
    expect(tags('#สวัสดีครับ #2026 #new_year')).toEqual([
      'สวัสดีครับ',
      '2026',
      'new_year',
    ]);
  });

  it('ignores a # inside a word or after another tag', () => {
    expect(tags('abc#tag #one#two ##three')).toEqual(['one']);
  });

  it('ignores a # inside a link', () => {
    expect(tags('https://social.plus/docs/#setup and #real')).toEqual(['real']);
  });

  it('keeps positions right after an emoji', () => {
    const text = '🎉 #party';
    const [tag] = extractHashtags(text);
    expect(text.slice(tag.index, tag.index + tag.length)).toBe('#party');
  });

  it('cuts a tag at 100 characters and keeps the first 30 tags', () => {
    expect(tags(`#${'a'.repeat(120)}`)[0]).toHaveLength(100);
    const many = Array.from({ length: 35 }, (_, i) => `#tag${i}`).join(' ');
    expect(tags(many)).toHaveLength(30);
    expect(extractHashtags(many, Infinity)).toHaveLength(35);
  });
});

describe('getHashtagTexts', () => {
  it('drops repeats', () => {
    expect(getHashtagTexts(extractHashtags('#a #b #a'))).toEqual(['a', 'b']);
  });
});

describe('getPostHashtags', () => {
  it('reads both the saved list and the metadata, without repeats', () => {
    const metadata = { hashtags: extractHashtags('#a #b') };
    expect(getPostHashtags({ hashtags: ['a'], metadata })).toEqual(['a', 'b']);
  });

  it('copes with a missing post or unexpected metadata', () => {
    expect(getPostHashtags(undefined)).toEqual([]);
    expect(getPostHashtags({ metadata: { hashtags: 'a' } })).toEqual([]);
  });
});
