import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 4,
  },
  wrap: {
    flexWrap: 'wrap',
  },
  badge: {
    flexShrink: 1,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 20,
  },
  more: {
    flexShrink: 0,
  },
});
