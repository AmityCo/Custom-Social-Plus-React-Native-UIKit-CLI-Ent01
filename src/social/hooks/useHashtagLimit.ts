import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { ALERT, MAX_HASHTAGS } from '../../core/constants';
import { extractHashtags } from '../../core/utils/hashtag';

/**
 * Tells the user when a post goes over the hashtag limit, once each time it
 * does. The text can still be posted: the extra hashtags stay plain text.
 */
export function useHashtagLimit(text: string) {
  const isOverLimit = extractHashtags(text, Infinity).length > MAX_HASHTAGS;
  const wasOverLimit = useRef(isOverLimit);

  useEffect(() => {
    if (isOverLimit && !wasOverLimit.current) {
      Alert.alert(
        ALERT.HASHTAG.TOO_MANY.TITLE,
        ALERT.HASHTAG.TOO_MANY.MESSAGE.replace('%s', String(MAX_HASHTAGS)),
        [{ text: ALERT.ACTION.OK }]
      );
    }
    wasOverLimit.current = isOverLimit;
  }, [isOverLimit]);
}
