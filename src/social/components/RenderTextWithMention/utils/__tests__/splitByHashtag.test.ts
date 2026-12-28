import { splitByHashtag } from '../splitByHashtag';

const found = (text: string, hashtags?: string[]) =>
  splitByHashtag(text, hashtags)
    .filter((part) => part.isHashtag)
    .map((part) => part.text);

describe('splitByHashtag', () => {
  it('returns the whole text when there are no hashtags to split out', () => {
    expect(splitByHashtag('Hi #happy', [])).toEqual([
      { text: 'Hi #happy', isHashtag: false },
    ]);
    expect(splitByHashtag('Hi #happy')).toEqual([
      { text: 'Hi #happy', isHashtag: false },
    ]);
  });

  it('splits out the given hashtags and leaves others as text', () => {
    expect(splitByHashtag('Hi #happy and #sad.', ['happy'])).toEqual([
      { text: 'Hi ', isHashtag: false },
      { text: '#happy', isHashtag: true },
      { text: ' and #sad.', isHashtag: false },
    ]);
  });

  it('matches a whole tag only, with the same case', () => {
    expect(found('#Happy #happyday #happy', ['happy'])).toEqual(['#happy']);
  });

  it('never changes the characters of the text', () => {
    const text = '#a 🎉 x#b\n#สวัสดี https://social.plus/#a #a';
    const parts = splitByHashtag(text, ['a', 'b', 'สวัสดี']);
    expect(parts.map((part) => part.text).join('')).toBe(text);
  });
});
