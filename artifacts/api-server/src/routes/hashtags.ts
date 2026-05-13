import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, postsTable } from "@workspace/db";

const router: IRouter = Router();

const HASHTAG_RE = /#([a-zA-Z0-9_]+)/g;

// GET /hashtags/trending
router.get("/hashtags/trending", async (_req, res): Promise<void> => {
  const posts = await db
    .select({ content: postsTable.content })
    .from(postsTable)
    .orderBy(desc(postsTable.createdAt))
    .limit(200);

  const counts = new Map<string, number>();
  for (const { content } of posts) {
    const matches = content.matchAll(HASHTAG_RE);
    for (const m of matches) {
      const tag = m[1].toLowerCase();
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  const trending = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([tag, count]) => ({ tag, count }));

  res.json(trending);
});

export default router;
