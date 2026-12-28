import { Client } from '@amityco/ts-sdk-react-native';
import { useQueries } from '@tanstack/react-query';
import useConfig from '../../../hooks/useConfig';
import { getBadgeTags, UserTag } from '../utils/getBadgeTags';

const STALE_TIME_5_MINUTES = 5 * 60 * 1000;

/** What the server sends in `user.tags`. The SDK types it as `string[]`. */
type UserTagAssignment = { tagId: string; assignedAt: string };

export type TaggedUser = Pick<Amity.User, 'userId' | 'tags'>;

/**
 * A user in a feed only carries the IDs of their tags, and the tag endpoints
 * are for admins. The user endpoint is the one that also sends the name and
 * colors, which the SDK leaves out, so this calls it directly.
 */
const fetchUserTag = async (
  userId: string,
  tagId: string
): Promise<UserTag | null> => {
  const { data } = await Client.getActiveClient().http.get<{
    tags?: UserTag[];
  }>(`/api/v3/users/${encodeURIComponent(userId)}`);
  return data.tags?.find((tag) => tag._id === tagId) ?? null;
};

/**
 * The user's tags that `user_tag_badges` in the UIKit config allows as badges.
 * Each tag is fetched once, not once per user.
 */
export const useUserTagBadges = (user?: TaggedUser | null): UserTag[] => {
  const { userTagBadges: badgeIds = [] } = useConfig();
  const assignments = (user?.tags ?? []) as unknown as UserTagAssignment[];

  const tags = useQueries({
    queries: (user && badgeIds.length > 0 ? assignments : []).map(
      ({ tagId }) => ({
        queryKey: ['asc-uikit', 'UserTag', tagId],
        queryFn: () => fetchUserTag(user!.userId, tagId),
        staleTime: STALE_TIME_5_MINUTES,
      })
    ),
  }).map(({ data }) => data);

  return getBadgeTags(tags, badgeIds);
};
