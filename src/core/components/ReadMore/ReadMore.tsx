import { StyleProp, StyleSheet, TextStyle } from 'react-native';
import RNReadMore, { ReadMoreProps } from '@fawazahmed/react-native-read-more';
import { useFontFamily } from '../../providers/FontProvider';

/**
 * The library's ReadMore, with the host's configured fonts applied.
 *
 * ReadMore renders React Native's own `Text`, so it misses the font family the
 * UIKit's `Text` sets. In a host whose theme defines a global typeface, the
 * text was then measured with one font and drawn with another, and a comment
 * bubble cut off its last letter ("Hello" showed as "Hell").
 *
 * The family goes in through the styles, not `customTextComponent`: ReadMore
 * uses the styles for its hidden measuring text too, so both stay in step.
 */
export function ReadMore({
  style,
  seeMoreStyle,
  seeLessStyle,
  ...props
}: ReadMoreProps) {
  const resolveFontFamily = useFontFamily();

  // An unset style stays unset, so the library's own defaults still apply.
  const withFont = (textStyle?: StyleProp<TextStyle>) => {
    if (!resolveFontFamily || !textStyle) return textStyle;
    const fontFamily = resolveFontFamily(
      StyleSheet.flatten(textStyle)?.fontWeight
    );
    return fontFamily ? [textStyle, { fontFamily }] : textStyle;
  };

  return (
    <RNReadMore
      {...props}
      style={withFont(style)}
      seeMoreStyle={withFont(seeMoreStyle)}
      seeLessStyle={withFont(seeLessStyle)}
    />
  );
}
