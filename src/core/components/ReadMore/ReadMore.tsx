import { Children, createContext, ReactNode, useContext } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextProps,
  TextStyle,
} from 'react-native';
import RNReadMore, {
  ReadMoreProps as RNReadMoreProps,
} from '@fawazahmed/react-native-read-more';
import { useFontFamily } from '../../providers/FontProvider';

type FormatText = (text: string) => ReactNode;

type ReadMoreProps = Omit<RNReadMoreProps, 'children'> & {
  children: string;
  /**
   * Styles parts of the text, such as hashtags or a search keyword. Must return
   * strings and React Native `Text`, and must not change the characters.
   */
  formatText?: FormatText;
};

const FormatTextContext = createContext<FormatText | undefined>(undefined);

/**
 * Formats the text as it is drawn, so that ReadMore itself only handles plain
 * strings. Given nested `Text` instead, ReadMore crashes the app when the place
 * it cuts for "See more" falls inside one of them.
 */
function FormattedText({ children, ...props }: TextProps) {
  const formatText = useContext(FormatTextContext);
  // Only ReadMore's own "See more" and "See less" labels are pressable.
  const isLabel = !!props.onPress;

  return (
    <RNText {...props}>
      {isLabel || !formatText
        ? children
        : Children.map(children, (child) =>
            typeof child === 'string' ? formatText(child) : child
          )}
    </RNText>
  );
}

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
  formatText,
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

  const readMore = (
    <RNReadMore
      {...props}
      // The library takes a component here; its types ask for a node.
      {...(formatText && { customTextComponent: FormattedText as any })}
      style={withFont(style)}
      seeMoreStyle={withFont(seeMoreStyle)}
      seeLessStyle={withFont(seeLessStyle)}
    />
  );

  if (!formatText) return readMore;
  return (
    <FormatTextContext.Provider value={formatText}>
      {readMore}
    </FormatTextContext.Provider>
  );
}
