import { getBadgeTags, UserTag } from '../getBadgeTags';

const tag = (values: Partial<UserTag>): UserTag => ({
  _id: 'a1',
  tagId: 'a1',
  name: 'Founding Member',
  backgroundColor: '#1F3A5F',
  textColor: '#FFFFFF',
  isDeleted: false,
  ...values,
});

describe('getBadgeTags', () => {
  const founding = tag({});
  const internal = tag({ _id: 'b2', tagId: 'b2', name: 'At risk' });

  it('returns only the tags in the config', () => {
    expect(getBadgeTags([internal, founding], ['a1'])).toEqual([founding]);
    expect(getBadgeTags([internal, founding], [])).toEqual([]);
  });

  it('follows the order of the config', () => {
    expect(getBadgeTags([founding, internal], ['b2', 'a1'])).toEqual([
      internal,
      founding,
    ]);
  });

  it('accepts an ID that was set through the API', () => {
    const custom = tag({ tagId: 'founding-member' });
    expect(getBadgeTags([custom], ['founding-member'])).toEqual([custom]);
  });

  it('leaves out deleted tags and tags that are not loaded', () => {
    expect(
      getBadgeTags([tag({ isDeleted: true }), null, undefined], ['a1'])
    ).toEqual([]);
  });
});
