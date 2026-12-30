import { Linking, Text as RNText } from 'react-native';
import { useStyles } from './styles';
import { Fragment, memo, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { IMentionPosition } from '../../../core/types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../core/routes/RouteParamList';
import { createUrlRegex } from '../../../core/constants';
import { ReadMore } from '../../../core/components/ReadMore';
import { Text } from '../../../core/components/Text';
import { useFontFamily } from '../../../core/providers/FontProvider';
import { splitByHashtag } from './utils/splitByHashtag';
import { splitByKeyword } from './utils/splitByKeyword';

interface IrenderTextWithMention {
  mentionPositionArr: IMentionPosition[];
  textPost: string;
  isTitle?: boolean;
  keyword?: string;
  /** The hashtags to make tappable, without the #. */
  hashtags?: string[];
  /** Called with the tapped hashtag, including the #. */
  onPressHashtag?: (hashtag: string) => void;
}

interface LinkInfo {
  link: string;
  index: number;
  length: number;
}

const RenderTextWithMention: React.FC<IrenderTextWithMention> = ({
  mentionPositionArr,
  textPost,
  isTitle,
  keyword,
  hashtags,
  onPressHashtag,
}) => {
  const styles = useStyles();
  const resolveFontFamily = useFontFamily();
  const navigation =
    useNavigation() as NativeStackNavigationProp<RootStackParamList>;
  const linkArr = useCallback((text: string): LinkInfo[] => {
    const links: LinkInfo[] = [];
    const urlRegex = createUrlRegex();
    let match;
    while ((match = urlRegex.exec(text)) !== null) {
      links.push({
        link: match[0],
        index: match.index,
        length: match[0].length,
      });
    }
    return links;
  }, []);

  const heightlightTextPositions = [
    ...linkArr(textPost),
    ...mentionPositionArr,
  ].sort((a, b) => a.index - b.index) as (IMentionPosition & LinkInfo)[];

  const mentionClick = useCallback(
    (userId: string) => {
      navigation.navigate('UserProfile', {
        userId: userId,
      });
    },
    [navigation]
  );
  const handleLinkClick = useCallback(async (url: string) => {
    try {
      const hasProtocol = /^(https?|ftp|mailto):/.test(url);
      const formattedUrl = hasProtocol ? url : `https://${url}`;
      await Linking.openURL(formattedUrl);
    } catch (error) {
      console.warn('Failed to open URL:', error);
    }
  }, []);

  const handleOnClick = useCallback(
    (link: string, userId: string) => {
      if (link) return handleLinkClick(link);
      return mentionClick(userId);
    },
    [handleLinkClick, mentionClick]
  );

  const renderKeyword = (text: string) => {
    if (!keyword) return text;
    const highlightFont = resolveFontFamily?.(
      styles.keywordHighlight.fontWeight
    );
    return splitByKeyword(text, keyword).map((part, i) =>
      part.isMatch ? (
        <RNText
          key={`keyword-${i}`}
          allowFontScaling={false}
          style={[
            styles.keywordHighlight,
            highlightFont && { fontFamily: highlightFont },
          ]}
        >
          {part.text}
        </RNText>
      ) : (
        part.text
      )
    );
  };

  const renderText = (text: string) => {
    if (!hashtags?.length) return renderKeyword(text);
    return splitByHashtag(text, hashtags).map((part, i) => {
      if (!part.isHashtag) {
        return (
          <Fragment key={`text-${i}`}>{renderKeyword(part.text)}</Fragment>
        );
      }
      // Already the results of this hashtag, so a tap opens the post instead.
      const isCurrentSearch =
        part.text.toLowerCase() === keyword?.trim().toLowerCase();
      return (
        <RNText
          key={`hashtag-${i}`}
          allowFontScaling={false}
          style={styles.mentionText}
          {...(!isCurrentSearch && {
            accessibilityRole: 'link',
            onPress: () => onPressHashtag?.(part.text),
          })}
        >
          {renderKeyword(part.text)}
        </RNText>
      );
    });
  };

  if (heightlightTextPositions.length === 0) {
    return (
      <ReadMore
        key={textPost}
        formatText={keyword || hashtags?.length ? renderText : undefined}
        numberOfLines={8}
        seeMoreStyle={styles.moreLessButton}
        style={[styles.inputText, isTitle && styles.bold]}
        seeLessStyle={styles.moreLessButton}
        seeLessText=""
      >
        {textPost}
      </ReadMore>
    );
  }

  let currentPosition = 0;
  const result: (string | React.ReactElement)[][] =
    heightlightTextPositions.map(({ index, length, userId, link }, i) => {
      // Add non-highlighted text before the mention
      const nonHighlightedText = textPost.slice(currentPosition, index);
      // Add highlighted text
      const highlightedText = (
        <Text
          allowFontScaling={false}
          onPress={() => handleOnClick(link, userId)}
          key={`highlighted-${i}`}
          style={styles.mentionText}
          selectable
        >
          {textPost.slice(index, index + length)}
        </Text>
      );

      // Update currentPosition for the next iteration
      currentPosition = index + length;

      // Return an array of non-highlighted and highlighted text
      return [
        <Fragment key={`text-${i}`}>{renderText(nonHighlightedText)}</Fragment>,
        highlightedText,
      ];
    });

  // Add any remaining non-highlighted text after the mentions
  const remainingText = textPost.slice(currentPosition);
  result.push([
    <Text
      allowFontScaling={false}
      selectable
      key="nonHighlighted-last"
      style={[styles.inputText, isTitle && styles.bold]}
    >
      {renderText(remainingText)}
    </Text>,
  ]);

  // Flatten the array and render
  return (
    <Text
      allowFontScaling={false}
      selectable
      style={[styles.inputText, isTitle && styles.bold]}
    >
      {result.flat()}
    </Text>
  );
};

export default memo(RenderTextWithMention);
