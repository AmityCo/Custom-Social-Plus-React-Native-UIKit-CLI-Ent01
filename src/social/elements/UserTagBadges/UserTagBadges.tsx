import { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { Typography } from '../../../core/components/Typography/Typography';
import { ComponentID, ElementID, PageID } from '../../enums';
import { useAmityElement } from '../../hooks/useUiKitReference';
import { TaggedUser, useUserTagBadges } from './hooks/useUserTagBadges';
import { styles } from './styles';

type UserTagBadgesProps = {
  user?: TaggedUser | null;
  pageId?: PageID;
  componentId?: ComponentID;
  style?: StyleProp<ViewStyle>;
  /** Shown after the badges, only when the user has any. */
  children?: ReactNode;
};

export function UserTagBadges({
  user,
  pageId = PageID.WildCardPage,
  componentId = ComponentID.WildCardComponent,
  style,
  children,
}: UserTagBadgesProps) {
  const { accessibilityId, isExcluded } = useAmityElement({
    pageId,
    componentId,
    elementId: ElementID.user_tag_badge,
  });
  const tags = useUserTagBadges(user);

  if (isExcluded || tags.length === 0) return null;

  return (
    <View style={[styles.container, style]}>
      {tags.map((tag) => (
        <View
          key={tag._id}
          testID={accessibilityId}
          style={[styles.badge, { backgroundColor: tag.backgroundColor }]}
        >
          <Typography.CaptionSmall
            numberOfLines={1}
            style={{ color: tag.textColor }}
          >
            {tag.name}
          </Typography.CaptionSmall>
        </View>
      ))}
      {children}
    </View>
  );
}
