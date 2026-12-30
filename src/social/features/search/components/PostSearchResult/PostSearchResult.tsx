import { FlatList } from 'react-native';
import Divider from '../../../../components/Divider';
import NoResult from '../../../../components/NoResult';
import PostFeedSkeleton from '../../../../components/PostFeedSkeleton';
import AmityPostContentComponent from '../../../post/components/Content';
import { AmityPostContentComponentStyleEnum } from '../../../../enums/AmityPostContentComponentStyle';
import { PageID } from '../../../../enums';
import { usePostSearchResult } from './hooks/usePostSearchResult';
import { useStyles } from './styles';

type PostSearchResultProps = {
  keyword: string;
  pageId?: PageID;
};

export function PostSearchResult({
  keyword,
  pageId = PageID.WildCardPage,
}: PostSearchResultProps) {
  const styles = useStyles();
  const {
    isExcluded,
    accessibilityId,
    query,
    posts,
    isSearching,
    isEmpty,
    onEndReached,
  } = usePostSearchResult({ keyword, pageId });

  if (isExcluded) return null;

  return (
    <FlatList
      testID={accessibilityId}
      accessibilityLabel={accessibilityId}
      style={styles.container}
      data={posts}
      keyExtractor={(item) => item.postId}
      renderItem={({ item }) => (
        <>
          <AmityPostContentComponent
            post={item}
            keyword={query}
            AmityPostContentComponentStyle={
              AmityPostContentComponentStyleEnum.feed
            }
          />
          {/* After the last post too, to show where it ends. */}
          <Divider />
        </>
      )}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListFooterComponent={isSearching ? <PostFeedSkeleton /> : null}
      ListEmptyComponent={isEmpty ? <NoResult style={styles.empty} /> : null}
    />
  );
}
