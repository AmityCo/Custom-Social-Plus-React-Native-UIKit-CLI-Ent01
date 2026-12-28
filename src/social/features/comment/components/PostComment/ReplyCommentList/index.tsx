import { memo, useRef, useState } from 'react';

import {
  View,
  TouchableOpacity,
  Image,
  Modal,
  Animated,
  Alert,
} from 'react-native';
import { useStyles } from './styles';
import { SvgXml } from 'react-native-svg';
import {
  editIcon,
  likeCircle,
  personXml,
  reportOutLine,
  storyDraftDeletHyperLink,
  threeDots,
} from '../../../../../../core/assets/icons/xml';
import type { UserInterface } from '../../../../../../core/types';
import {
  addCommentReaction,
  removeCommentReaction,
} from '../../../../../../core/legacy/comment';
import { Pressable } from 'react-native';
import useAuth from '../../../../../../core/hooks/useAuth';
import { useSyncedText } from '../../../../../../core/hooks/useSyncedText';
import { useTimeDifference } from '../../../../../hooks/useTimeDifference';
import { useGlobalBehavior } from '../../../../../hooks/useGlobalBehavior';
import { unReportTargetById } from '../../../../../../core/legacy/feed';
import Skeleton from '../../../../../../core/components/Skeleton/Skeleton';
import EditCommentModal from '../../../../../components/legacy/EditCommentModal';
import { useTheme } from 'react-native-paper';
import type { MyMD3Theme } from '../../../../../../core/providers/AmityUIKitProvider';
import { IMentionPosition } from '../../../../../../core/types';
import ModeratorBadgeElement from '../../../../../elements/ModeratorBadgeElement/ModeratorBadgeElement';
import { BrandBadge } from '../../../../../elements/BrandBadge';
import { UserTagBadges } from '../../../../../elements/UserTagBadges';
import { ComponentID, PageID } from '../../../../../enums';
import AmityReactionListComponent from '../../../../reaction/components/List';
import RenderTextWithMention from '../../../../../components/RenderTextWithMention/RenderTextWithMention';
import uiSlice from '../../../../../../core/stores/slices/uiSlice';
import { useUIKitDispatch } from '../../../../../../core/stores/store';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../../../core/routes/RouteParamList';
import { Text } from '../../../../../../core/components/Text';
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
}
export interface IReplyCommentList {
  commentId: string;
  commentDetail: IComment;
  onDelete?: (commentId: string) => void;
}

const ReplyCommentList = ({
  commentDetail,
  onDelete,
  commentId,
}: IReplyCommentList) => {
  const {
    data,
    user,
    createdAt,
    reactions,
    myReactions,
    editedAt,
    mentionPosition,
    targetType,
    targetId,
  } = commentDetail;

  const theme = useTheme() as MyMD3Theme;
  const styles = useStyles();
  const dispatch = useUIKitDispatch();
  const { showToastMessage } = uiSlice.actions;
  const timeDifference = useTimeDifference(createdAt);
  const [isLike, setIsLike] = useState<boolean>(
    myReactions ? myReactions.includes('like') : false
  );
  const [likeReaction, setLikeReaction] = useState<number>(
    reactions.like ? reactions.like : 0
  );
  const { client, apiRegion } = useAuth();
  const [textComment, setTextComment] = useSyncedText(data?.text);
  const [isVisible, setIsVisible] = useState(false);
  const [isReactionListVisible, setIsReactionListVisible] = useState(false);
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
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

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

  // Web parity: visitors see Like but taps show the sign-in toast
  const { handleGlobalBehavior, isVisitorOrBot } = useGlobalBehavior();
  const onPressLike = () =>
    handleGlobalBehavior({ defaultBehavior: addReactionToComment });

  const deleteReplyComment = () => {
    Alert.alert('Delete reply', 'This reply will be permanently deleted.', [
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
          outputRange: [600, 0],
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

  const onPressCommentReaction = () => {
    setIsReactionListVisible(true);
  };

  return (
    <View key={commentId} style={styles.replyCommentWrap}>
      <View style={styles.replyHeaderSection}>
        <TouchableOpacity
          onPress={() =>
            user?.userId &&
            navigation.navigate('UserProfile', {
              userId: user?.userId || '',
            })
          }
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
              onPress={() =>
                user?.userId &&
                navigation.navigate('UserProfile', {
                  userId: user?.userId || '',
                })
              }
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
                  communityId={targetId}
                  userId={user?.userId}
                  pageID={PageID.WildCardPage}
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
              <RenderTextWithMention
                textPost={textComment}
                mentionPositionArr={mentionPosition ?? []}
              />
              // <LinkPreview
              //   text={textComment}
              //   mentionPositionArr={commentMentionPosition}
              // />
            )}
          </View>

          <View style={styles.actionSection}>
            <View style={styles.rowContainer}>
              <View style={styles.timeRow}>
                <Text allowFontScaling={false} style={styles.headerTextTime}>
                  {timeDifference}
                </Text>
                {(editedAt !== createdAt || isEditComment) && (
                  <Text allowFontScaling={false} style={styles.headerTextTime}>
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
              {!isVisitorOrBot && (
                <TouchableOpacity onPress={openModal} style={styles.threeDots}>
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
                    Edit reply
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={deleteReplyComment}
                  style={styles.modalRow}
                >
                  <SvgXml
                    xml={storyDraftDeletHyperLink()}
                    width="20"
                    height="20"
                  />
                  <Text allowFontScaling={false} style={styles.deleteText}>
                    {' '}
                    Delete reply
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
                  {isReportByMe ? 'Unreport reply' : 'Report reply'}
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
          contentType={ReportContentType.reply}
          contentId={commentId}
          onReported={() => setIsReportByMe(true)}
          onClose={closeReportReason}
        />
      )}
    </View>
  );
};
export default memo(ReplyCommentList);
