import { memo, useEffect, useRef, useState } from 'react';

import {
  View,
  TouchableOpacity,
  Image,
  Modal,
  Animated,
  Alert,
  FlatList,
} from 'react-native';
import { useStyles } from './styles';
import { SvgXml } from 'react-native-svg';
import {
  editIcon,
  expandIcon,
  likeCircle,
  personXml,
  reportOutLine,
  storyDraftDeletHyperLink,
  threeDots,
} from '../../../../../../core/assets/icons/xml';
import type {
  UserInterface,
  IMentionPosition,
} from '../../../../../../core/types';

import {
  addCommentReaction,
  removeCommentReaction,
} from '../../../../../../core/legacy/comment';
import { getAmityUser } from '../../../../../../core/legacy/user';
import { Pressable } from 'react-native';
import useAuth from '../../../../../../core/hooks/useAuth';
import { useSyncedText } from '../../../../../../core/hooks/useSyncedText';
import { unReportTargetById } from '../../../../../../core/legacy/feed';
import Skeleton from '../../../../../../core/components/Skeleton/Skeleton';
import EditCommentModal from '../../../../../components/legacy/EditCommentModal';
import { useTheme } from 'react-native-paper';
import type { MyMD3Theme } from '../../../../../../core/providers/AmityUIKitProvider';
import ReplyCommentList from '../ReplyCommentList/index';
import { CommentRepository } from '@amityco/ts-sdk-react-native';
import { useGlobalBehavior, useTimeDifference } from '../../../../../hooks';
import ModeratorBadgeElement from '../../../../../elements/ModeratorBadgeElement/ModeratorBadgeElement';
import { BrandBadge } from '../../../../../elements/BrandBadge';
import { UserTagBadges } from '../../../../../elements/UserTagBadges';
import { ComponentID, PageID } from '../../../../../enums';
import { LinkPreview } from '../../../../../components/PreviewLink/LinkPreview';
import AmityReactionListComponent from '../../../../reaction/components/List';
import uiSlice from '../../../../../../core/stores/slices/uiSlice';
import { useUIKitDispatch } from '../../../../../../core/stores/store';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../../../core/routes/RouteParamList';
import { Text } from '../../../../../../core/components/Text';
import { isPendingComment, isVisibleComment } from '../../../../../utils';
import {
  ContentReportReason,
  useCommentReportedByMe,
  useReportReasonSheet,
} from '../../../../report/ContentReportReason';
import { ReportContentType } from '../../../../../types';

export interface IComment {
  commentId: string;
  data: Record<string, any>;
  dataType: string | undefined;
  myReactions: string[];
  reactions: Record<string, number>;
  user: UserInterface | undefined;
  updatedAt: string | undefined;
  editedAt: string | undefined;
  createdAt: string;
  childrenComment: string[];
  referenceId: string;
  mentionees?: string[];
  mentionPosition?: IMentionPosition[];
  childrenNumber: number;
  targetType?: string;
  targetId?: string;
  /** Sent, but not yet confirmed by the server. */
  isPending?: boolean;
}
export interface ICommentList {
  commentDetail: IComment;
  isReplyComment?: boolean;
  onDelete: (commentId: string) => void;
  onClickReply: (user: UserInterface, commentId: string) => void;
  postType: Amity.CommentReferenceType;
  disabledInteraction?: boolean;
  onNavigate?: () => void;
}

const CommentListItem = ({
  commentDetail,
  onDelete,
  onClickReply,
  postType,
  disabledInteraction,
  onNavigate,
}: ICommentList) => {
  const theme = useTheme() as MyMD3Theme;
  const styles = useStyles();

  const {
    commentId,
    data,
    user,
    createdAt,
    reactions,
    myReactions,
    editedAt,
    mentionPosition,
    referenceId,
    targetType,
    targetId,
    childrenNumber,
  } = commentDetail ?? {};
  const timeDifference = useTimeDifference(createdAt);
  const dispatch = useUIKitDispatch();
  const { showToastMessage } = uiSlice.actions;
  const [isLike, setIsLike] = useState<boolean>(
    myReactions ? myReactions.includes('like') : false
  );
  const [likeReaction, setLikeReaction] = useState<number>(
    reactions?.like ? reactions?.like : 0
  );

  const { client, apiRegion } = useAuth();
  const [replyCommentList, setReplyCommentList] = useState<IComment[]>([]);
  const [previewReplyCommentList, setPreviewReplyCommentList] = useState<
    IComment[]
  >([]);
  const [replyCommentCollection, setReplyCommentCollection] =
    useState<Amity.LiveCollection<Amity.InternalComment<any>>>();
  const { onNextPage, hasNextPage } = replyCommentCollection ?? {};
  const [isOpenReply, setIsOpenReply] = useState<boolean>(false);
  const [textComment, setTextComment] = useSyncedText(data?.text);
  const [isVisible, setIsVisible] = useState(false);
  const {
    isReportedByMe: isReportByMe,
    isCheckingReportedByMe,
    checkReportedByMe,
    setIsReportedByMe: setIsReportByMe,
  } = useCommentReportedByMe(commentId);
  const {
    isReportReasonVisible,
    openReportReason,
    closeReportReason,
    onMenuDismiss,
  } = useReportReasonSheet();
  const [editCommentModal, setEditCommentModal] = useState<boolean>(false);
  const [isEditComment, setIsEditComment] = useState<boolean>(false);
  const slideAnimation = useRef(new Animated.Value(0)).current;
  const [isReactionListVisible, setIsReactionListVisible] = useState(false);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  useEffect(() => {
    getReplyComments();
    setIsOpenReply(false);
    return () => {
      setIsOpenReply(false);
    };
  }, []);

  const openModal = () => {
    setIsVisible(true);
    // Report or Unreport is decided now, not when the row appeared.
    if (user?.userId !== (client as Amity.Client).userId) checkReportedByMe();
  };

  const closeModal = () => {
    Animated.timing(slideAnimation, {
      toValue: 0,
      duration: 100,
      useNativeDriver: true,
    }).start(() => setIsVisible(false));
  };
  const formatReplyComments = async (
    replyComments,
    isPreviewReply: boolean = false
  ) => {
    if (isPreviewReply) {
      setPreviewReplyCommentList([]);
    } else {
      setReplyCommentList([]);
    }

    if (replyComments && replyComments.length > 0) {
      const formattedCommentList = await Promise.all(
        replyComments.map(async (item: Amity.InternalComment<any>) => {
          const { userObject } = await getAmityUser(item.userId);
          let formattedUserObject: UserInterface;
          formattedUserObject = {
            userId: userObject.data.userId,
            displayName: userObject.data.displayName,
            avatarFileId: userObject.data.avatarFileId,
            avatarCustomUrl: userObject.data?.avatarCustomUrl,
            isBrand: userObject.data?.isBrand,
            tags: userObject.data?.tags,
            createdAt: userObject.data?.createdAt,
            isDeleted: userObject.data?.isDeleted,
          };

          return {
            targetType: item.targetType,
            // An optimistic reply has no targetId yet; it shares its parent's.
            targetId: item.targetId || targetId,
            commentId: item.commentId,
            data: item.data as Record<string, any>,
            dataType: item.dataType,
            myReactions: item.myReactions as string[],
            reactions: item.reactions as Record<string, number>,
            user: formattedUserObject as UserInterface,
            updatedAt: item.updatedAt,
            editedAt: item.editedAt,
            createdAt: item.createdAt,
            childrenComment: item.children,
            referenceId: item.referenceId,
            mentionPosition: item?.metadata?.mentioned,
            isPending: isPendingComment(item),
          };
        })
      );
      if (isPreviewReply) {
        setPreviewReplyCommentList([...formattedCommentList]);
      } else {
        setReplyCommentList([...formattedCommentList]);
      }
    }
  };
  const getReplyComments = async () => {
    const getCommentsParams: Amity.CommentLiveCollection = {
      referenceType: postType,
      referenceId: referenceId, // post ID
      // No `dataTypes` filter here - see isVisibleComment.
      limit: 5,
      parentId: commentId,
    };

    CommentRepository.getComments(getCommentsParams, (result) => {
      setReplyCommentCollection(result);
      formatReplyComments(result.data?.filter(isVisibleComment));
    });
  };
  const openReplyComment = () => {
    setIsOpenReply(true);
    getReplyComments();
  };

  const addReactionToComment: () => Promise<void> = async () => {
    if (isLike && likeReaction) {
      setLikeReaction(likeReaction - 1);
      setIsLike(false);
      await removeCommentReaction(commentId, 'like');
    } else {
      setIsLike(true);
      setLikeReaction(likeReaction + 1);
      await addCommentReaction(commentId, 'like');
    }
  };

  const deleteComment = () => {
    Alert.alert('Delete comment', 'This comment will be permanently deleted.', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onDelete && onDelete(commentId),
      },
    ]);
    setIsVisible(false);
  };
  const reportCommentObject = async () => {
    if (isReportByMe) {
      const unReportPost = await unReportTargetById('comment', commentId);
      setIsVisible(false);
      setIsReportByMe(false);
      if (unReportPost) {
        dispatch(
          showToastMessage({
            toastMessage: 'Comment unreported',
            isSuccessToast: true,
          })
        );
      }
    } else {
      // Reporting now goes through the reason sheet, which submits the flag
      // itself and reports back through onReported.
      openReportReason();
    }
  };
  const modalStyle = {
    transform: [
      {
        translateY: slideAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [580, 0], // Adjust this value to control the sliding distance
        }),
      },
    ],
  };

  const openEditCommentModal = () => {
    setIsVisible(false);
    setEditCommentModal(true);
  };
  const onEditComment = (editText: string) => {
    setIsEditComment(true);
    setEditCommentModal(false);
    setTextComment(editText);
  };
  const onCloseEditCommentModal = () => {
    setEditCommentModal(false);
  };

  const onHandleReply = () => {
    onClickReply && onClickReply(user, commentId);
  };

  // Web parity: visitors see Like/Reply but taps show the sign-in toast
  const { handleGlobalBehavior, isVisitorOrBot } = useGlobalBehavior();
  const onPressLike = () =>
    handleGlobalBehavior({ defaultBehavior: addReactionToComment });
  const onPressReply = () =>
    handleGlobalBehavior({ defaultBehavior: onHandleReply });

  const onPressCommentReaction = () => {
    onNavigate && onNavigate();
    setIsReactionListVisible(true);
  };

  const replyCount =
    childrenNumber === 0 ? replyCommentList.length : childrenNumber;

  return (
    <View key={commentId} style={styles.commentWrap}>
      <View style={styles.headerSection}>
        <TouchableOpacity
          onPress={() => {
            user?.userId &&
              navigation.navigate('UserProfile', {
                userId: user?.userId || '',
              });
          }}
        >
          {user?.avatarFileId ? (
            <Image
              style={styles.avatar}
              source={{
                uri: user?.avatarCustomUrl
                  ? user?.avatarCustomUrl
                  : `https://api.${apiRegion}.amity.co/api/v3/files/${user?.avatarFileId}/download`,
              }}
            />
          ) : (
            <View style={styles.avatar}>
              <SvgXml xml={personXml} width="20" height="16" />
            </View>
          )}
        </TouchableOpacity>
        <View style={styles.rightSection}>
          <View style={styles.commentBubble}>
            <TouchableOpacity
              onPress={() => {
                user?.userId &&
                  navigation.navigate('UserProfile', {
                    userId: user?.userId || '',
                  });
              }}
            >
              <View style={styles.displayNameRow}>
                <Text
                  allowFontScaling={false}
                  style={styles.headerText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {user?.displayName}
                </Text>
                {user?.isBrand && <BrandBadge width={16} height={16} />}
              </View>
            </TouchableOpacity>
            {targetType === 'community' && targetId ? (
              <View style={styles.badges}>
                <ModeratorBadgeElement
                  pageID={PageID.WildCardPage}
                  communityId={targetId}
                  userId={user?.userId}
                  componentID={ComponentID.post_content}
                />
                <UserTagBadges
                  user={user}
                  componentId={ComponentID.post_content}
                />
              </View>
            ) : (
              <UserTagBadges
                user={user}
                componentId={ComponentID.post_content}
                style={styles.badges}
              />
            )}
            {textComment && (
              <LinkPreview
                mentionPositionArr={mentionPosition}
                text={textComment}
              />
            )}
          </View>

          {!disabledInteraction && (
            <View style={styles.actionSection}>
              <View style={styles.rowContainer}>
                <View style={styles.timeRow}>
                  <Text allowFontScaling={false} style={styles.headerTextTime}>
                    {timeDifference}
                  </Text>
                  {(editedAt !== createdAt || isEditComment) && (
                    <Text
                      allowFontScaling={false}
                      style={styles.headerTextTime}
                    >
                      {' '}
                      (edited)
                    </Text>
                  )}
                </View>

                <TouchableOpacity onPress={onPressLike} style={styles.likeBtn}>
                  <Text
                    allowFontScaling={false}
                    style={isLike ? styles.likedText : styles.btnText}
                  >
                    {!isLike ? 'Like' : 'Liked'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onPressReply} style={styles.likeBtn}>
                  <Text allowFontScaling={false} style={styles.btnText}>
                    Reply
                  </Text>
                </TouchableOpacity>
                {!isVisitorOrBot && (
                  <TouchableOpacity
                    onPress={openModal}
                    style={styles.threeDots}
                  >
                    <SvgXml
                      xml={threeDots(theme.colors.base)}
                      width="20"
                      height="16"
                    />
                  </TouchableOpacity>
                )}
              </View>

              {likeReaction > 0 && (
                <TouchableOpacity
                  onPress={onPressCommentReaction}
                  style={styles.likeBtn}
                >
                  <Text allowFontScaling={false} style={styles.btnText}>
                    {likeReaction}
                  </Text>
                  <SvgXml
                    // eslint-disable-next-line react-native/no-inline-styles
                    style={{ marginLeft: 4 }}
                    xml={likeCircle}
                    width="20"
                    height="16"
                  />
                </TouchableOpacity>
              )}
            </View>
          )}

          {previewReplyCommentList.length > 0 && !isOpenReply && (
            <ReplyCommentList
              commentId={
                previewReplyCommentList[previewReplyCommentList.length - 1]
                  ?.commentId
              }
              commentDetail={
                previewReplyCommentList[previewReplyCommentList.length - 1]
              }
              onDelete={onDelete}
            />
          )}
          {isOpenReply && replyCommentList?.length > 0 && (
            <FlatList
              // Keeps a reply's open modal alive - see PostComment.
              removeClippedSubviews={false}
              data={replyCommentList}
              renderItem={({ item }) => (
                // Pending replies show faded and untappable, as comments do.
                <View
                  pointerEvents={item.isPending ? 'none' : 'auto'}
                  style={item.isPending && styles.pendingReply}
                >
                  <ReplyCommentList
                    commentId={item.commentId}
                    commentDetail={item}
                    onDelete={onDelete}
                  />
                </View>
              )}
              keyExtractor={(item) => item.commentId}
            />
          )}

          {replyCommentList?.length > 0 && !isOpenReply && (
            <TouchableOpacity
              onPress={() => openReplyComment()}
              style={styles.viewMoreReplyBtn}
            >
              <SvgXml xml={expandIcon} />
              <Text allowFontScaling={false} style={styles.viewMoreText}>
                View {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
              </Text>
            </TouchableOpacity>
          )}

          {isOpenReply && hasNextPage && (
            <TouchableOpacity
              onPress={() => onNextPage()}
              style={styles.viewMoreReplyBtn}
            >
              <SvgXml xml={expandIcon} />
              <Text allowFontScaling={false} style={styles.viewMoreText}>
                View more replies
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      <Modal
        animationType="fade"
        transparent={true}
        visible={isVisible}
        onRequestClose={closeModal}
        onDismiss={onMenuDismiss}
      >
        <Pressable onPress={closeModal} style={styles.modalContainer}>
          <Animated.View
            style={[
              styles.modalContent,
              modalStyle,
              user?.userId === (client as Amity.Client).userId &&
                styles.twoOptions,
            ]}
          >
            <View style={styles.handleBar} />
            {user?.userId === (client as Amity.Client).userId ? (
              <View>
                <TouchableOpacity
                  onPress={openEditCommentModal}
                  style={styles.modalRow}
                >
                  <SvgXml
                    xml={editIcon(theme.colors.base)}
                    width="20"
                    height="20"
                  />
                  <Text allowFontScaling={false} style={styles.deleteText}>
                    {' '}
                    Edit Comment
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={deleteComment}
                  style={styles.modalRow}
                >
                  <SvgXml
                    xml={storyDraftDeletHyperLink()}
                    width="20"
                    height="20"
                  />
                  <Text allowFontScaling={false} style={styles.deleteText}>
                    {' '}
                    Delete Comment
                  </Text>
                </TouchableOpacity>
              </View>
            ) : isCheckingReportedByMe ? (
              // Holds the row until the check answers, so Report can't be
              // tapped on an out-of-date answer.
              <View
                style={[styles.modalRow, styles.modalRowPlaceholder]}
                accessible
                accessibilityLabel="Loading"
              >
                <Skeleton.Circle width={20} height={20} />
                <Skeleton.Line width={120} height={12} />
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  // Close the options menu first: on iOS the report sheet
                  // waits for this Modal's onDismiss before presenting.
                  closeModal();
                  reportCommentObject();
                }}
                style={styles.modalRow}
              >
                <SvgXml
                  xml={reportOutLine(theme.colors.base)}
                  width="20"
                  height="20"
                />
                <Text allowFontScaling={false} style={styles.deleteText}>
                  {isReportByMe ? 'Unreport comment' : 'Report comment'}
                </Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        </Pressable>
      </Modal>
      <EditCommentModal
        visible={editCommentModal}
        commentDetail={commentDetail}
        onFinishEdit={onEditComment}
        onClose={onCloseEditCommentModal}
      />
      {isReactionListVisible && (
        <AmityReactionListComponent
          referenceId={commentId}
          referenceType="comment"
          isModalVisible={isReactionListVisible}
          onCloseModal={() => setIsReactionListVisible(false)}
        />
      )}
      {isReportReasonVisible && (
        <ContentReportReason
          contentType={ReportContentType.comment}
          contentId={commentId}
          onReported={() => setIsReportByMe(true)}
          onClose={closeReportReason}
        />
      )}
    </View>
  );
};
export default memo(CommentListItem);
