import { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from 'react-native-paper';
import { Typography } from '../../../core/components/Typography/Typography';
import type { MyMD3Theme } from '../../../core/providers/AmityUIKitProvider';
import { ComponentID, ElementID, PageID } from '../../enums';
import { useAmityElement } from '../../hooks/useUiKitReference';
import { BadgeUser, useUserTagBadges } from './hooks/useUserTagBadges';
import { styles } from './styles';

type UserTagBadgesProps = {
  user?: BadgeUser | null;
  pageId?: PageID;
  componentId?: ComponentID;
  /** How many badges to show before "+N". */
  max?: number;
  /** Shows every badge, on more lines if needed. */
  showAll?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Shown after the badges, only when the user has any. */
  children?: ReactNode;
};

export function UserTagBadges({
  user,
  pageId = PageID.WildCardPage,
  componentId = ComponentID.WildCardComponent,
  max = 2,
  showAll = false,
  style,
  children,
}: UserTagBadgesProps) {
  const theme = useTheme<MyMD3Theme>();
  const { accessibilityId, isExcluded } = useAmityElement({
    pageId,
    componentId,
    elementId: ElementID.user_tag_badge,
  });
  const badges = useUserTagBadges(isExcluded ? null : user);

  if (badges.length === 0) return null;

  const shownBadges = showAll ? badges : badges.slice(0, max);
  const hiddenCount = badges.length - shownBadges.length;

  return (
    <View style={[styles.container, showAll && styles.wrap, style]}>
      {shownBadges.map((badge) => (
        <View
          key={badge._id}
          testID={accessibilityId}
          style={[styles.badge, { backgroundColor: badge.backgroundColor }]}
        >
          <Typography.CaptionSmall
            numberOfLines={1}
            style={{ color: badge.textColor }}
          >
            {badge.name}
          </Typography.CaptionSmall>
        </View>
      ))}
      {hiddenCount > 0 && (
        <View
          testID={`${accessibilityId}_more`}
          style={[
            styles.badge,
            styles.more,
            { backgroundColor: theme.colors.background },
          ]}
        >
          <Typography.CaptionSmall style={{ color: theme.colors.baseShade1 }}>
            +{hiddenCount}
          </Typography.CaptionSmall>
        </View>
      )}
      {children}
    </View>
  );
}
