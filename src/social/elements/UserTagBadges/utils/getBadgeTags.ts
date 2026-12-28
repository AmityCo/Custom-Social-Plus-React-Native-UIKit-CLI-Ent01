export type UserTag = {
  _id: string;
  /** The ID shown in the console. The same as `_id` unless it was set through the API. */
  tagId: string;
  name: string;
  backgroundColor: string;
  textColor: string;
  isDeleted: boolean;
};

/** The tags that `badgeIds` allows as badges, in the order of `badgeIds`. */
export const getBadgeTags = (
  tags: (UserTag | null | undefined)[],
  badgeIds: string[]
): UserTag[] =>
  badgeIds.flatMap(
    (id) =>
      tags.find(
        (tag) => tag && !tag.isDeleted && (tag.tagId === id || tag._id === id)
      ) ?? []
  );
