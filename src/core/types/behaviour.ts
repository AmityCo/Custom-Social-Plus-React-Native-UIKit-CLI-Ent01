import { TabName } from '../../social/enums';
import type { ReportContentType } from '../../social/types';
import { UserProfilePageProps } from '../../social/features/user/Profile/Profile';
import { RootStackParamList } from '../routes/RouteParamList';

export type AddCategoryPageContext = {
  categories: Amity.Category[];
  onAddedAction: (categories: Amity.Category[]) => void;
};

export type AddMemberPageContext = {
  users: Amity.User[];
  onAddedAction: (users: Amity.User[]) => void;
};

export type CommunitySettingPageContext = {
  community: Amity.Community;
};

export type IntellectualPropertyReportContext = {
  /** The postId or commentId of the reported content. */
  contentId: string;
  /** A reply is reported as a comment, but keeps its own type here. */
  contentType: ReportContentType;
};

export interface IBehaviour {
  AmityGlobalBehavior?: {
    /**
     * Called when a visitor attempts a restricted action (comment, react,
     * follow, join…). Default shows a toast; override to open a sign-in flow.
     *
     * When the gated action is joining a community, the tapped `communityId` is
     * passed so the host can, for example, auto-join that community once the
     * visitor finishes creating a profile / signing in.
     */
    handleVisitorUserAction?: (communityId?: string) => void;
    /**
     * Called when a visitor session exceeds its daily usage limit (error
     * 400323). Providing this skips the default full-page
     * <VisitorUsageLimit /> swap so a custom error page can be shown instead.
     */
    handleVisitorUsageLimitReached?: () => void;
    /**
     * Called when "Sign in" is pressed on the usage-limit error page.
     * Default shows a toast; override to navigate to a sign-in flow.
     */
    handleVisitorUsageLimitSignIn?: () => void;
  };
  AmitySocialHomePageBehaviour?: {
    onChooseTab?: (arg?: string) => void;
  };
  AmitySocialHomeTopNavigationComponentBehaviour?: {
    goToGlobalSearchPage?: () => void;
    goToMyCommunitiesSearchPage?: () => void;
    onPressCreate?: () => void;
    /**
     * Called when the close (X) button in the social home header is pressed.
     * The button is only rendered when this callback is provided — the social
     * home page is typically a root screen, so there is no default back action.
     */
    onBack?: () => void;
    goToNotificationTrayPage?: () => void;
  };
  AmityGlobalFeedComponentBehavior?: {
    goToPostDetailPage?: (arg?: string) => void;
  };
  AmityPostContentComponentBehavior?: {
    goToCommunityProfilePage?: (arg?: {
      communityId?: string;
      communityName?: string;
    }) => void;
    goToUserProfilePage?: (arg?: { userId?: string }) => void;
    goToPostComposerPage?: () => void;
    /**
     * Called when a hashtag in a post is tapped. `keyword` includes the `#`.
     * Default opens the global search page on that hashtag's posts.
     */
    goToSocialGlobalSearchPage?: (context: { keyword: string }) => void;
  };
  AmityPostComposerPageBehavior?: {
    onPressPost?: () => void;
  };
  AmityCommunitySearchResultComponent?: {
    goToCommunityProfilePage?: (arg?: {
      targetId: string;
      targetType: TabName.Communities;
    }) => void;
    goToUserProfilePage?: (arg?: {
      targetId: string;
      targetType: TabName.Users;
    }) => void;
  };
  AmityEmptyNewsFeedComponent?: {
    onPressCreateCommunity?: () => void;
    onPressExploreCommunity?: () => void;
  };
  AmityMyCommunitiesComponentBehaviour?: {
    onPressCommunity?: (arg?: {
      communityId: string;
      communityName: string;
    }) => void;
  };
  AmityCreatePostMenuComponentBehavior?: {
    goToSelectPostTargetPage?: (arg?: { postType: 'post' | 'poll' }) => void;
    goToSelectPollPostTargetPage?: () => void;
  };
  AmityPostTargetSelectionPageBehavior?: {
    goToPostComposerPage?: (arg?: {
      community: Amity.Community;
      targetId: string;
      targetType: 'community' | 'user';
    }) => void;
    goToPollComposerPage?: (arg?: {
      targetId: string;
      targetType: 'community' | 'user';
      targetName?: string;
      postSetting?: ValueOf<
        Readonly<{
          ONLY_ADMIN_CAN_POST: 'ONLY_ADMIN_CAN_POST';
          ADMIN_REVIEW_POST_REQUIRED: 'ADMIN_REVIEW_POST_REQUIRED';
          ANYONE_CAN_POST: 'ANYONE_CAN_POST';
        }>
      >;
      needApprovalOnPostCreation?: boolean;
      isPublic?: boolean;
    }) => void;
    onClickClose?: () => void;
  };
  AmityCommunityProfilePageBehavior?: {
    goToPendingPostPage?: () => void;
    goToCommunitySettingPage?: () => void;
    goToPostComposerPage?: () => void;
    goToMemberListPage?: () => void;
    goToPostDetailPage?: (arg?: string) => void;
  };
  AmityPollTargetSelectionPageBehavior?: {
    goToPollPostComposerPage?: (arg?: {
      targetId: string;
      targetType: 'community' | 'user';
      targetName?: string;
      pop?: number;
      community?: Amity.Community;
    }) => void;
    onClickClose?: () => void;
  };
  AmityCommunitySetupPageBehavior?: {
    goToAddCategoryPage?: (context: AddCategoryPageContext) => void;
    goToAddMemberPage?: (context: AddMemberPageContext) => void;
    goToCommunityProfilePage?: (context: { communityId: string }) => void;
  };
  AmityCommunitySettingPageBehavior?: {
    goToEditCommunityPage?: (context: CommunitySettingPageContext) => void;
    goToMembershipPage?: (context: CommunitySettingPageContext) => void;
    goToNotificationPage?: (context: CommunitySettingPageContext) => void;
    goToPostPermissionPage?: (context: CommunitySettingPageContext) => void;
  };
  AmityCommunityMembershipPageBehavior?: {
    goToAddMemberPage?: (context: AddMemberPageContext) => void;
    goToUserProfilePage?: (context: UserProfilePageProps) => void;
  };
  AmityCommunityNotificationSettingPageBehavior?: {
    goToPostsNotificationSettingPage?: (
      context: CommunitySettingPageContext
    ) => void;

    goToCommentsNotificationSettingPage?: (
      context: CommunitySettingPageContext
    ) => void;
  };
  AmityUserProfilePageBehavior?: {
    goToPostComposerPage?: (context: RootStackParamList['CreatePost']) => void;
    goToPollPostComposerPage?: (
      context: RootStackParamList['PollPostComposer']
    ) => void;
    goToEditUserPage?: (context: RootStackParamList['EditUser']) => void;
    goToBlockedUsersPage?: () => void;
  };
  AmityBlockedUsersPageBehavior?: {
    goToUserProfilePage?: (context: RootStackParamList['UserProfile']) => void;
  };
  AmityNotificationTrayPageBehavior?: {
    goToPostDetailPage?: (context: RootStackParamList['PostDetail']) => void;
    goToCommunityProfilePage?: (
      context: RootStackParamList['CommunityProfilePage']
    ) => void;
    goToUserProfilePage?: (context: RootStackParamList['UserProfile']) => void;
    goToEditUserPage?: (context: RootStackParamList['EditUser']) => void;
  };
  AmityUserRelationshipPageBehavior?: {
    goToUserProfilePage?: (context: RootStackParamList['UserProfile']) => void;
  };
  AmityUserProfileHeaderComponentBehavior?: {
    goToUserRelationshipPage?: (
      context: RootStackParamList['UserRelationship']
    ) => void;
    goToPendingFollowRequestPage?: () => void;
  };
  AmityUserPendingFollowRequestsPageBehavior?: {
    goToUserProfilePage?: (context: RootStackParamList['UserProfile']) => void;
  };
  AmityUserFeedComponentBehavior?: {
    goToPostDetailPage?: (arg?: string) => void;
  };
  AmityContentReportReasonComponentBehavior?: {
    /**
     * Called when "Continue to Intellectual Property Policy" is pressed, once a
     * post, comment or reply has been reported for intellectual property
     * infringement. Open your policy page or claim form here; the guest pastes
     * the content ID into it. Called after the report sheet has closed.
     *
     * Without it, the dialog still shows the content ID to copy, with a Close
     * button and no Continue.
     */
    goToIntellectualPropertyPolicy?: (
      context: IntellectualPropertyReportContext
    ) => void;
  };
}
