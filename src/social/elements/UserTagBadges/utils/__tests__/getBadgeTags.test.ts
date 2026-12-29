import {
  getBadgeKey,
  getBadgeTags,
  getEarnedJoinBadges,
  UserTag,
} from '../getBadgeTags';

const tag = (values: Partial<UserTag>): UserTag => ({
  _id: 'a1',
  name: 'Founder',
  description: 'For founders badge:Founder',
  backgroundColor: '#1F3A5F',
  textColor: '#FFFFFF',
  isDeleted: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...values,
});

describe('getBadgeKey', () => {
  it.each([
    ['badge:Founder', 'founder'],
    ['For founders badge:Founder', 'founder'],
    ['Badge: Founder ', 'founder'],
    ['badge:Top Contributor', 'top contributor'],
    ['badge:Founder, joined in February', 'founder'],
  ])('reads %p', (description, key) => {
    expect(getBadgeKey(tag({ description }))).toBe(key);
  });

  it.each([
    undefined,
    '',
    'For Founder',
    '#badge',
    'badge:',
    'badge: ',
    'mybadge:x',
  ])('finds no badge in %p', (description) => {
    expect(getBadgeKey(tag({ description }))).toBeFalsy();
  });
});

describe('getBadgeTags', () => {
  const founder = tag({});
  const top = tag({
    _id: 'b2',
    name: 'Top Contributor',
    description: 'badge:Top Contributor',
    createdAt: '2026-02-01T00:00:00.000Z',
  });
  const topFan = tag({
    _id: 'c3',
    name: 'Top Fan',
    description: 'badge:Top Fan',
    createdAt: '2026-03-01T00:00:00.000Z',
  });

  it('returns every marked tag, oldest first', () => {
    expect(getBadgeTags([topFan, founder, top])).toEqual([
      founder,
      top,
      topFan,
    ]);
  });

  it('leaves out internal, deleted and not loaded tags', () => {
    const internal = tag({ _id: 'd4', description: 'QA accounts' });
    const deleted = tag({ _id: 'e5', isDeleted: true });
    expect(getBadgeTags([internal, deleted, null, undefined])).toEqual([]);
  });

  it('keeps only the newest tag for the same badge', () => {
    const replacement = tag({
      _id: 'f6',
      name: 'Founding Member',
      description: 'New look badge:founder',
      createdAt: '2026-04-01T00:00:00.000Z',
    });
    expect(getBadgeTags([founder, replacement])).toEqual([replacement]);
    expect(getBadgeTags([replacement, founder])).toEqual([replacement]);
  });
});

describe('getEarnedJoinBadges', () => {
  const february = {
    badge: 'Founder',
    tag_user_id: 'badges',
    joined_from: '2027-02-01T00:00:00-05:00',
    joined_before: '2027-03-01T00:00:00-05:00',
  };
  const isEarned = (joinedAt?: string, joinBadge = february) =>
    getEarnedJoinBadges([joinBadge], joinedAt).length === 1;

  it('is only for February of that year', () => {
    expect(isEarned('2027-02-14T10:00:00.000Z')).toBe(true);
    expect(isEarned('2025-02-14T10:00:00.000Z')).toBe(false);
    expect(isEarned('2026-02-14T10:00:00.000Z')).toBe(false);
    expect(isEarned('2026-12-29T10:00:00.000Z')).toBe(false);
    expect(isEarned('2027-01-14T10:00:00.000Z')).toBe(false);
    expect(isEarned('2027-03-14T10:00:00.000Z')).toBe(false);
    expect(isEarned('2028-02-14T10:00:00.000Z')).toBe(false);
  });

  it('follows the time zone in the config at both ends', () => {
    expect(isEarned('2027-02-01T04:59:59.999Z')).toBe(false);
    expect(isEarned('2027-02-01T05:00:00.000Z')).toBe(true);
    expect(isEarned('2027-03-01T04:59:59.999Z')).toBe(true);
    expect(isEarned('2027-03-01T05:00:00.000Z')).toBe(false);
  });

  it('gives nothing without a join date, a valid period or the setting', () => {
    const joinedAt = '2027-02-14T10:00:00.000Z';
    expect(isEarned(undefined)).toBe(false);
    expect(isEarned(joinedAt, { ...february, joined_from: 'February' })).toBe(
      false
    );
    expect(getEarnedJoinBadges([], joinedAt)).toEqual([]);
  });
});
