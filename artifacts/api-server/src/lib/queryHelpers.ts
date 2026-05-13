import { and, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import {
  bookmarksTable,
  commentsTable,
  db,
  followsTable,
  likesTable,
  postsTable,
  usersTable,
} from "@workspace/db";

export interface UserProfileRow {
  id: number;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarInitials: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
  createdAt: string;
}

export interface PostRow {
  id: number;
  type: string;
  content: string;
  mediaUrl: string | null;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isFriend: boolean;
  createdAt: string;
  user: UserProfileRow;
}

export async function getUserProfile(
  userId: number,
  currentUserId: number
): Promise<UserProfileRow | null> {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  if (!user) return null;

  const [followersResult] = await db
    .select({ value: count() })
    .from(followsTable)
    .where(eq(followsTable.followingId, userId));

  const [followingResult] = await db
    .select({ value: count() })
    .from(followsTable)
    .where(eq(followsTable.followerId, userId));

  const [postsResult] = await db
    .select({ value: count() })
    .from(postsTable)
    .where(eq(postsTable.userId, userId));

  const [followRow] = await db
    .select()
    .from(followsTable)
    .where(
      and(
        eq(followsTable.followerId, currentUserId),
        eq(followsTable.followingId, userId)
      )
    );

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarColor: user.avatarColor,
    avatarInitials: user.avatarInitials,
    bio: user.bio,
    followersCount: Number(followersResult?.value ?? 0),
    followingCount: Number(followingResult?.value ?? 0),
    postsCount: Number(postsResult?.value ?? 0),
    isFollowing: !!followRow,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function buildPostRow(
  post: typeof postsTable.$inferSelect,
  currentUserId: number
): Promise<PostRow> {
  const userProfile = await getUserProfile(post.userId, currentUserId);

  const [likesResult] = await db
    .select({ value: count() })
    .from(likesTable)
    .where(eq(likesTable.postId, post.id));

  const [commentsResult] = await db
    .select({ value: count() })
    .from(commentsTable)
    .where(eq(commentsTable.postId, post.id));

  const [likeRow] = await db
    .select()
    .from(likesTable)
    .where(
      and(eq(likesTable.postId, post.id), eq(likesTable.userId, currentUserId))
    );

  const [bookmarkRow] = await db
    .select()
    .from(bookmarksTable)
    .where(
      and(
        eq(bookmarksTable.postId, post.id),
        eq(bookmarksTable.userId, currentUserId)
      )
    );

  const [followRow] = await db
    .select()
    .from(followsTable)
    .where(
      and(
        eq(followsTable.followerId, currentUserId),
        eq(followsTable.followingId, post.userId)
      )
    );

  return {
    id: post.id,
    type: post.type,
    content: post.content,
    mediaUrl: post.mediaUrl,
    likesCount: Number(likesResult?.value ?? 0),
    commentsCount: Number(commentsResult?.value ?? 0),
    isLiked: !!likeRow,
    isBookmarked: !!bookmarkRow,
    isFriend: post.userId === currentUserId || !!followRow,
    createdAt: post.createdAt.toISOString(),
    user: userProfile ?? {
      id: post.userId,
      username: "unknown",
      displayName: "Unknown",
      avatarColor: "#94A3B8",
      avatarInitials: "??",
      bio: "",
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isFollowing: false,
      createdAt: post.createdAt.toISOString(),
    },
  };
}

export async function getPostsWithMeta(
  posts: (typeof postsTable.$inferSelect)[],
  currentUserId: number
): Promise<PostRow[]> {
  return Promise.all(posts.map((p) => buildPostRow(p, currentUserId)));
}

export function parseUserId(header: string | undefined): number {
  const id = parseInt(header ?? "1", 10);
  return isNaN(id) ? 1 : id;
}
