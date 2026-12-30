import { useEffect, useMemo, useState } from 'react';
import { ComponentID, PageID } from '../../../../../enums';
import { matchHashtag } from '../../../../../../core/utils/hashtag';
import { useAmityComponent } from '../../../../../hooks';
import {
  useSearchPostWithHashtagCollection,
  useSemanticSearchPostCollection,
} from '../../../../../hooks/collections';

const SEARCH_DEBOUNCE_MS = 300;

// Same as iOS: the feed card can't show file, audio or mixed-media posts.
const isSupportedPost = (post: Amity.Post) =>
  post.structureType !== 'mixed' &&
  !post.childrenPosts?.some(
    (child) => child.dataType === 'file' || child.dataType === 'audio'
  );

/**
 * The posts that really have the hashtag, those with exactly that one first.
 *
 * The hashtag search only knows hashtags saved with a post, in the same case.
 * Posts made by older apps only have the #tag in their text: the text search
 * finds those, along with posts that merely contain the word.
 */
function mergeHashtagPosts(
  savedPosts: Amity.Post[],
  textPosts: Amity.Post[],
  keyword: string
): Amity.Post[] {
  const savedIds = new Set(savedPosts.map(({ postId }) => postId));
  const matches = [
    ...savedPosts,
    ...textPosts.filter(({ postId }) => !savedIds.has(postId)),
  ].map((post) => {
    const { text } = (post.data ?? {}) as { text?: string };
    return { post, match: matchHashtag(text, keyword) };
  });

  return (['exact', 'prefix'] as const).flatMap((kind) =>
    matches.filter(({ match }) => match === kind).map(({ post }) => post)
  );
}

type UsePostSearchResultParams = {
  keyword: string;
  pageId: PageID;
};

export function usePostSearchResult({
  keyword,
  pageId,
}: UsePostSearchResultParams) {
  const componentId = ComponentID.post_search_result;
  const { isExcluded, accessibilityId } = useAmityComponent({
    pageId,
    componentId,
  });

  const trimmedKeyword = keyword.trim();
  const [query, setQuery] = useState(trimmedKeyword);

  useEffect(() => {
    const timeout = setTimeout(
      () => setQuery(trimmedKeyword),
      SEARCH_DEBOUNCE_MS
    );
    return () => clearTimeout(timeout);
  }, [trimmedKeyword]);

  const isHashtagSearch = query.length > 1 && query.startsWith('#');

  const semanticSearch = useSemanticSearchPostCollection({
    query: isHashtagSearch ? query.slice(1) : query,
    matchingOnlyParentPost: true,
  });
  const hashtagSearch = useSearchPostWithHashtagCollection({
    hashtags: isHashtagSearch ? [query.slice(1)] : [],
    targetType: 'all',
    matchingOnlyParentPost: true,
    enabled: isHashtagSearch,
  });
  const activeSearches = isHashtagSearch
    ? [hashtagSearch, semanticSearch]
    : [semanticSearch];
  const hasMore = activeSearches.some((search) => search.hasMore);

  // Results for the previous keyword stay hidden until the new search starts.
  const isTyping = trimmedKeyword !== query;
  const isSearching =
    !!trimmedKeyword &&
    (isTyping ||
      activeSearches.some(
        ({ isLoading, isLoadingFirstPage }) => isLoading || isLoadingFirstPage
      ));

  const searchResult = useMemo(() => {
    if (!query || isTyping) return [];
    const posts = isHashtagSearch
      ? mergeHashtagPosts(hashtagSearch.posts, semanticSearch.posts, query)
      : semanticSearch.posts;
    return posts.filter(isSupportedPost);
  }, [
    hashtagSearch.posts,
    isHashtagSearch,
    isTyping,
    query,
    semanticSearch.posts,
  ]);

  const loadMore = () =>
    activeSearches.forEach((search) => {
      if (search.hasMore) search.loadMore();
    });

  // A page can hold only posts that have the word but not the hashtag.
  const isPageWithoutMatches =
    isHashtagSearch && !isSearching && hasMore && searchResult.length === 0;

  useEffect(() => {
    if (isPageWithoutMatches) loadMore();
    // loadMore is new on every render; only a finished page should trigger it.
  }, [isPageWithoutMatches]);

  const isEmpty =
    !!query &&
    !isSearching &&
    !isPageWithoutMatches &&
    searchResult.length === 0;

  const onEndReached = () => {
    if (hasMore && !isSearching && !isPageWithoutMatches) loadMore();
  };

  return {
    isExcluded,
    accessibilityId,
    query,
    posts: searchResult,
    isSearching: isSearching || isPageWithoutMatches,
    isEmpty,
    onEndReached,
  };
}
