import { Router, type IRouter } from "express";
import { and, desc, eq, inArray, like } from "drizzle-orm";
import { db, followsTable, postsTable } from "@workspace/db";
import { getPostsWithMeta, parseUserId } from "../lib/queryHelpers";

const router: IRouter = Router();

// GET /feed
router.get("/feed", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const mediaType = typeof req.query.mediaType === "string" ? req.query.mediaType : "all";
  const audience = typeof req.query.audience === "string" ? req.query.audience : "forYou";
  const hashtag = typeof req.query.hashtag === "string" ? req.query.hashtag.replace(/^#/, "").toLowerCase() : "";

  let query = db.select().from(postsTable);

  if (audience === "friends") {
    const followed = await db
      .select({ followingId: followsTable.followingId })
      .from(followsTable)
      .where(eq(followsTable.followerId, currentUserId));

    const friendIds = [currentUserId, ...followed.map((f) => f.followingId)];

    if (friendIds.length === 1) {
      query = query.where(eq(postsTable.userId, currentUserId)) as typeof query;
    } else {
      query = query.where(inArray(postsTable.userId, friendIds)) as typeof query;
    }
  }

  if (mediaType !== "all") {
    const validTypes = ["text", "photo", "video"];
    if (validTypes.includes(mediaType)) {
      query = query.where(eq(postsTable.type, mediaType)) as typeof query;
    }
  }

  if (hashtag) {
    query = query.where(like(postsTable.content, `%#${hashtag}%`)) as typeof query;
  }

  const posts = await query.orderBy(desc(postsTable.createdAt)).limit(50);
  const result = await getPostsWithMeta(posts, currentUserId);
  res.json(result);
});

export default router;
