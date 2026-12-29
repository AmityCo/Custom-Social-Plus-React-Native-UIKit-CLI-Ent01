import { Client } from '@amityco/ts-sdk-react-native';
import { useQueries } from '@tanstack/react-query';
import useConfig from '../../../hooks/useConfig';
import {
  getBadgeKey,
  getBadgeTags,
  getEarnedJoinBadges,
  UserTag,
} from '../utils/getBadgeTags';

const STALE_TIME_5_MINUTES = 5 * 60 * 1000;

/** What the server sends in `user.tags`. The SDK types it as `string[]`. */
type UserTagAssignment = { tagId: string; assignedAt: string };

export type BadgeUser = Pick<Amity.User, 'userId' | 'tags'> & {
  createdAt?: string;
  isDeleted?: boolean;
};

const requests = new Map<string, Promise<UserTag[]>>();

/**
 * A user in a feed only carries the IDs of their tags, and the tag endpoints
 * are for admins. The user endpoint is the one that also sends the name,
 * description and colors, which the SDK leaves out, so this calls it directly.
 * Looking up several tags of one user at once makes one request.
 */
const fetchUserTags = (userId: string) => {
  const request =
    requests.get(userId) ??
    Client.getActiveClient()
      .http.get<{ tags?: UserTag[] }>(
        `/api/v3/users/${encodeURIComponent(userId)}`
      )
      .then(({ data }) => data.tags ?? [])
      .finally(() => requests.delete(userId));
  requests.set(userId, request);
  return request;
};

const fetchUserTag = async (userId: string, tagId: string) =>
  (await fetchUserTags(userId)).find((tag) => tag._id === tagId) ?? null;

/**
 * The tags to show as the user's badges: their own that have `badge:Name` in the
 * description, and the ones from `user_join_badges` in the UIKit config for when
 * they joined. Each tag is fetched once, not once per user. A deleted user has
 * no badges.
 */
export const useUserTagBadges = (creator?: BadgeUser | null): UserTag[] => {
  const { userJoinBadges = [] } = useConfig();
  const user = creator?.isDeleted ? null : creator;
  const assignments = (user?.tags ?? []) as unknown as UserTagAssignment[];

  const ownTags = useQueries({
    queries: assignments.map(({ tagId }) => ({
      queryKey: ['asc-uikit', 'UserTag', tagId],
      queryFn: () => fetchUserTag(user!.userId, tagId),
      staleTime: STALE_TIME_5_MINUTES,
    })),
  }).map(({ data }) => data);

  const joinTags = useQueries({
    queries: getEarnedJoinBadges(userJoinBadges, user?.createdAt).map(
      ({ badge, tag_user_id }) => ({
        queryKey: ['asc-uikit', 'UserTags', tag_user_id],
        queryFn: () => fetchUserTags(tag_user_id),
        staleTime: STALE_TIME_5_MINUTES,
        select: (tags: UserTag[]) =>
          tags.filter((tag) => getBadgeKey(tag) === badge.trim().toLowerCase()),
      })
    ),
  }).flatMap(({ data }) => data ?? []);

  return getBadgeTags([...ownTags, ...joinTags]);
};
