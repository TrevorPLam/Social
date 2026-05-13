import { Router, type IRouter } from "express";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, followsTable, notificationsTable, postsTable, usersTable } from "@workspace/db";
import { getUserProfile, getPostsWithMeta, parseUserId } from "../lib/queryHelpers";

const router: IRouter = Router();

// GET /users/me
router.get("/users/me", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const profile = await getUserProfile(currentUserId, currentUserId);
  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(profile);
});

// PATCH /users/me
router.patch("/users/me", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const { displayName, bio, avatarColor } = req.body as {
    displayName?: string;
    bio?: string;
    avatarColor?: string;
  };

  const updates: Partial<{ displayName: string; bio: string; avatarColor: string }> = {};
  if (displayName != null) updates.displayName = displayName;
  if (bio != null) updates.bio = bio;
  if (avatarColor != null) updates.avatarColor = avatarColor;

  if (Object.keys(updates).length > 0) {
    await db.update(usersTable).set(updates).where(eq(usersTable.id, currentUserId));
  }

  const profile = await getUserProfile(currentUserId, currentUserId);
  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(profile);
});

// GET /users
router.get("/users", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  let users;
  if (q) {
    users = await db
      .select()
      .from(usersTable)
      .where(
        or(
          ilike(usersTable.username, `%${q}%`),
          ilike(usersTable.displayName, `%${q}%`)
        )
      )
      .limit(20);
  } else {
    users = await db.select().from(usersTable).limit(20);
  }

  const profiles = await Promise.all(
    users.map((u) => getUserProfile(u.id, currentUserId))
  );
  res.json(profiles.filter(Boolean));
});

// GET /users/:userId
router.get("/users/:userId", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(rawId, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }
  const profile = await getUserProfile(userId, currentUserId);
  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(profile);
});

// POST /users/:userId/follow  (toggle)
router.post("/users/:userId/follow", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const targetId = parseInt(rawId, 10);
  if (isNaN(targetId) || targetId === currentUserId) {
    res.status(400).json({ error: "Invalid target user" });
    return;
  }

  const [existing] = await db
    .select()
    .from(followsTable)
    .where(
      and(
        eq(followsTable.followerId, currentUserId),
        eq(followsTable.followingId, targetId)
      )
    );

  if (existing) {
    await db
      .delete(followsTable)
      .where(
        and(
          eq(followsTable.followerId, currentUserId),
          eq(followsTable.followingId, targetId)
        )
      );
  } else {
    await db
      .insert(followsTable)
      .values({ followerId: currentUserId, followingId: targetId });

    // Create a follow notification for the target user
    await db.insert(notificationsTable).values({
      recipientId: targetId,
      actorId: currentUserId,
      type: "follow",
      postId: null,
    });
  }

  const profile = await getUserProfile(targetId, currentUserId);
  res.json({
    isFollowing: !existing,
    followersCount: profile?.followersCount ?? 0,
  });
});

// GET /users/:userId/posts
router.get("/users/:userId/posts", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(rawId, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  const posts = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.userId, userId))
    .orderBy(desc(postsTable.createdAt))
    .limit(50);

  const result = await getPostsWithMeta(posts, currentUserId);
  res.json(result);
});

export default router;
