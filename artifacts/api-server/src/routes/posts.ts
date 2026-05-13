import { Router, type IRouter } from "express";
import { and, count, desc, eq } from "drizzle-orm";
import {
  bookmarksTable,
  commentsTable,
  db,
  likesTable,
  notificationsTable,
  postsTable,
  usersTable,
} from "@workspace/db";
import { buildPostRow, getUserProfile, parseUserId } from "../lib/queryHelpers";

const router: IRouter = Router();

// POST /posts
router.post("/posts", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const { type, content, mediaUrl } = req.body as {
    type?: string;
    content?: string;
    mediaUrl?: string;
  };

  if (!content || typeof content !== "string") {
    res.status(400).json({ error: "content is required" });
    return;
  }
  const validTypes = ["text", "photo", "video"];
  const postType = validTypes.includes(type ?? "") ? type! : "text";

  const [post] = await db
    .insert(postsTable)
    .values({
      userId: currentUserId,
      type: postType,
      content: content.trim(),
      mediaUrl: mediaUrl ?? null,
    })
    .returning();

  const result = await buildPostRow(post, currentUserId);
  res.status(201).json(result);
});

// GET /posts/:postId
router.get("/posts/:postId", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  if (isNaN(postId)) {
    res.status(400).json({ error: "Invalid post ID" });
    return;
  }

  const [post] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, postId));

  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const result = await buildPostRow(post, currentUserId);
  res.json(result);
});

// DELETE /posts/:postId
router.delete("/posts/:postId", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  if (isNaN(postId)) {
    res.status(400).json({ error: "Invalid post ID" });
    return;
  }

  const [post] = await db
    .select()
    .from(postsTable)
    .where(and(eq(postsTable.id, postId), eq(postsTable.userId, currentUserId)));

  if (!post) {
    res.status(404).json({ error: "Post not found or not yours" });
    return;
  }

  await db.delete(postsTable).where(eq(postsTable.id, postId));
  res.sendStatus(204);
});

// POST /posts/:postId/like  (toggle)
router.post("/posts/:postId/like", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  if (isNaN(postId)) {
    res.status(400).json({ error: "Invalid post ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(likesTable)
    .where(and(eq(likesTable.postId, postId), eq(likesTable.userId, currentUserId)));

  if (existing) {
    await db
      .delete(likesTable)
      .where(and(eq(likesTable.postId, postId), eq(likesTable.userId, currentUserId)));
  } else {
    await db.insert(likesTable).values({ postId, userId: currentUserId });
    // Notify post owner (skip if self-like)
    const [post] = await db.select({ userId: postsTable.userId }).from(postsTable).where(eq(postsTable.id, postId));
    if (post && post.userId !== currentUserId) {
      await db.insert(notificationsTable).values({
        recipientId: post.userId,
        actorId: currentUserId,
        type: "like",
        postId,
      });
    }
  }

  const [countResult] = await db
    .select({ value: count() })
    .from(likesTable)
    .where(eq(likesTable.postId, postId));

  res.json({
    isLiked: !existing,
    likesCount: Number(countResult?.value ?? 0),
  });
});

// POST /posts/:postId/bookmark  (toggle)
router.post("/posts/:postId/bookmark", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  if (isNaN(postId)) {
    res.status(400).json({ error: "Invalid post ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(bookmarksTable)
    .where(
      and(eq(bookmarksTable.postId, postId), eq(bookmarksTable.userId, currentUserId))
    );

  if (existing) {
    await db
      .delete(bookmarksTable)
      .where(
        and(eq(bookmarksTable.postId, postId), eq(bookmarksTable.userId, currentUserId))
      );
  } else {
    await db.insert(bookmarksTable).values({ postId, userId: currentUserId });
  }

  res.json({ isBookmarked: !existing });
});

// GET /posts/:postId/comments
router.get("/posts/:postId/comments", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  if (isNaN(postId)) {
    res.status(400).json({ error: "Invalid post ID" });
    return;
  }

  const comments = await db
    .select()
    .from(commentsTable)
    .where(eq(commentsTable.postId, postId))
    .orderBy(desc(commentsTable.createdAt));

  const result = await Promise.all(
    comments.map(async (c) => {
      const user = await getUserProfile(c.userId, currentUserId);
      return {
        id: c.id,
        content: c.content,
        createdAt: c.createdAt.toISOString(),
        user: user ?? {
          id: c.userId,
          username: "unknown",
          displayName: "Unknown",
          avatarColor: "#94A3B8",
          avatarInitials: "??",
          bio: "",
          followersCount: 0,
          followingCount: 0,
          postsCount: 0,
          isFollowing: false,
          createdAt: c.createdAt.toISOString(),
        },
      };
    })
  );
  res.json(result);
});

// POST /posts/:postId/comments
router.post("/posts/:postId/comments", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  if (isNaN(postId)) {
    res.status(400).json({ error: "Invalid post ID" });
    return;
  }

  const { content } = req.body as { content?: string };
  if (!content || typeof content !== "string") {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const [comment] = await db
    .insert(commentsTable)
    .values({ postId, userId: currentUserId, content: content.trim() })
    .returning();

  // Notify post owner (skip if self-comment)
  const [post] = await db.select({ userId: postsTable.userId }).from(postsTable).where(eq(postsTable.id, postId));
  if (post && post.userId !== currentUserId) {
    await db.insert(notificationsTable).values({
      recipientId: post.userId,
      actorId: currentUserId,
      type: "comment",
      postId,
    });
  }

  const user = await getUserProfile(currentUserId, currentUserId);
  res.status(201).json({
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    user,
  });
});

export default router;
