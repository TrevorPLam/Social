import { Router, type IRouter } from "express";
import { and, count, eq, gt, desc } from "drizzle-orm";
import { db, storiesTable, storyViewsTable, usersTable } from "@workspace/db";
import { getUserProfile, parseUserId } from "../lib/queryHelpers";

const router: IRouter = Router();

function getExpiryDate(): Date {
  const d = new Date();
  d.setHours(d.getHours() + 24);
  return d;
}

async function buildStoryItem(
  story: typeof storiesTable.$inferSelect,
  currentUserId: number
) {
  const user = await getUserProfile(story.userId, currentUserId);
  const [viewRow] = await db
    .select()
    .from(storyViewsTable)
    .where(
      and(
        eq(storyViewsTable.storyId, story.id),
        eq(storyViewsTable.viewerId, currentUserId)
      )
    );
  const [viewCount] = await db
    .select({ value: count() })
    .from(storyViewsTable)
    .where(eq(storyViewsTable.storyId, story.id));

  return {
    id: story.id,
    userId: story.userId,
    content: story.content,
    backgroundColor: story.backgroundColor,
    mediaUrl: story.mediaUrl ?? null,
    mediaType: story.mediaType ?? null,
    expiresAt: story.expiresAt.toISOString(),
    createdAt: story.createdAt.toISOString(),
    isViewed: !!viewRow,
    viewsCount: Number(viewCount?.value ?? 0),
    user: user ?? {
      id: story.userId,
      username: "unknown",
      displayName: "Unknown",
      avatarColor: "#94A3B8",
      avatarInitials: "??",
      bio: "",
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isFollowing: false,
      createdAt: story.createdAt.toISOString(),
    },
  };
}

// GET /stories — stories from followed users + own stories
router.get("/stories", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const now = new Date();

  const allUsers = await db.select().from(usersTable);

  const results: {
    userId: number;
    user: Awaited<ReturnType<typeof getUserProfile>>;
    stories: Awaited<ReturnType<typeof buildStoryItem>>[];
    hasUnviewed: boolean;
  }[] = [];

  for (const u of allUsers) {
    const profile = await getUserProfile(u.id, currentUserId);
    if (!profile) continue;
    const isOwnUser = u.id === currentUserId;
    const isFollowed = profile.isFollowing;
    if (!isOwnUser && !isFollowed) continue;

    const stories = await db
      .select()
      .from(storiesTable)
      .where(and(eq(storiesTable.userId, u.id), gt(storiesTable.expiresAt, now)))
      .orderBy(desc(storiesTable.createdAt));

    if (stories.length === 0 && !isOwnUser) continue;

    const items = await Promise.all(stories.map((s) => buildStoryItem(s, currentUserId)));
    const hasUnviewed = items.some((s) => !s.isViewed);

    results.push({ userId: u.id, user: profile, stories: items, hasUnviewed });
  }

  results.sort((a, b) => {
    if (a.userId === currentUserId) return -1;
    if (b.userId === currentUserId) return 1;
    if (a.hasUnviewed !== b.hasUnviewed) return a.hasUnviewed ? -1 : 1;
    return 0;
  });

  res.json(results);
});

// GET /stories/:userId — stories by a specific user
router.get("/stories/:userId", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const userId = parseInt(req.params.userId, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  const now = new Date();
  const stories = await db
    .select()
    .from(storiesTable)
    .where(and(eq(storiesTable.userId, userId), gt(storiesTable.expiresAt, now)))
    .orderBy(desc(storiesTable.createdAt));

  const items = await Promise.all(stories.map((s) => buildStoryItem(s, currentUserId)));
  res.json(items);
});

// POST /stories — create a story
router.post("/stories", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const { content, backgroundColor, mediaUrl, mediaType } = req.body as {
    content?: string;
    backgroundColor?: string;
    mediaUrl?: string;
    mediaType?: string;
  };

  const hasMedia = mediaUrl && mediaType;
  if (!hasMedia && (!content || content.trim().length === 0)) {
    res.status(400).json({ error: "content or media is required" });
    return;
  }

  const [story] = await db
    .insert(storiesTable)
    .values({
      userId: currentUserId,
      content: content?.trim() ?? "",
      backgroundColor: backgroundColor ?? "#0EA5E9",
      mediaUrl: mediaUrl ?? null,
      mediaType: mediaType ?? null,
      expiresAt: getExpiryDate(),
    })
    .returning();

  const item = await buildStoryItem(story, currentUserId);
  res.status(201).json(item);
});

// POST /stories/:storyId/view — mark a story as viewed
router.post("/stories/:storyId/view", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const storyId = parseInt(req.params.storyId, 10);
  if (isNaN(storyId)) {
    res.status(400).json({ error: "Invalid story ID" });
    return;
  }

  const [story] = await db
    .select()
    .from(storiesTable)
    .where(eq(storiesTable.id, storyId));

  if (!story) {
    res.status(404).json({ error: "Story not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(storyViewsTable)
    .where(
      and(
        eq(storyViewsTable.storyId, storyId),
        eq(storyViewsTable.viewerId, currentUserId)
      )
    );

  if (!existing) {
    await db.insert(storyViewsTable).values({
      storyId,
      viewerId: currentUserId,
    });
  }

  res.status(204).send();
});

// DELETE /stories/:storyId — delete own story
router.delete("/stories/:storyId", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const storyId = parseInt(req.params.storyId, 10);
  if (isNaN(storyId)) {
    res.status(400).json({ error: "Invalid story ID" });
    return;
  }

  const [story] = await db
    .select()
    .from(storiesTable)
    .where(and(eq(storiesTable.id, storyId), eq(storiesTable.userId, currentUserId)));

  if (!story) {
    res.status(404).json({ error: "Story not found" });
    return;
  }

  await db.delete(storiesTable).where(eq(storiesTable.id, storyId));
  res.status(204).send();
});

export default router;
