import { useCallback, useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../core/routes/RouteParamList';
import { getTextHashtags } from '../../../../core/utils/hashtag';
import { useBehaviour } from '../../../providers/BehaviourProvider';

export function usePostHashtags(text?: string) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { AmityPostContentComponentBehavior } = useBehaviour();

  const hashtags = useMemo(() => getTextHashtags(text), [text]);

  const onPressHashtag = useCallback(
    (hashtag: string) => {
      if (AmityPostContentComponentBehavior?.goToSocialGlobalSearchPage) {
        return AmityPostContentComponentBehavior.goToSocialGlobalSearchPage({
          keyword: hashtag,
        });
      }
      // push, not navigate: a hashtag tapped in search results opens its own
      // results, and going back returns to the previous ones.
      return navigation.push('AmitySocialGlobalSearchPage', {
        keyword: hashtag,
      });
    },
    [AmityPostContentComponentBehavior, navigation]
  );

  return { hashtags, onPressHashtag };
}
