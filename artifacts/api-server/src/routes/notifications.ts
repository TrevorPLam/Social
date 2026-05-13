import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, notificationsTable, usersTable, postsTable } from "@workspace/db";
import { parseUserId } from "../lib/queryHelpers";

const router: IRouter = Router();

// GET /notifications
router.get("/notifications", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);

  const rows = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.recipientId, currentUserId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  const result = await Promise.all(
    rows.map(async (n) => {
      const [actor] = await db
        .select({
          id: usersTable.id,
          username: usersTable.username,
          displayName: usersTable.displayName,
          avatarColor: usersTable.avatarColor,
          avatarInitials: usersTable.avatarInitials,
        })
        .from(usersTable)
        .where(eq(usersTable.id, n.actorId));

      let postPreview: string | null = null;
      if (n.postId) {
        const [post] = await db
          .select({ content: postsTable.content })
          .from(postsTable)
          .where(eq(postsTable.id, n.postId));
        postPreview = post?.content ?? null;
      }

      return {
        id: n.id,
        type: n.type,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
        postId: n.postId ?? null,
        postPreview,
        actor: actor
          ? {
              id: actor.id,
              username: actor.username,
              displayName: actor.displayName,
              avatarColor: actor.avatarColor,
              avatarInitials: actor.avatarInitials,
            }
          : null,
      };
    })
  );

  res.json(result);
});

// GET /notifications/unread-count
router.get("/notifications/unread-count", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);

  const rows = await db
    .select()
    .from(notificationsTable)
    .where(
      and(
        eq(notificationsTable.recipientId, currentUserId),
        eq(notificationsTable.isRead, false)
      )
    );

  res.json({ count: rows.length });
});

// PATCH /notifications/read-all
router.patch("/notifications/read-all", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);

  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(notificationsTable.recipientId, currentUserId),
        eq(notificationsTable.isRead, false)
      )
    );

  res.sendStatus(204);
});

// PATCH /notifications/:notificationId/read
router.patch("/notifications/:notificationId/read", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const notificationId = parseInt(req.params.notificationId, 10);
  if (isNaN(notificationId)) {
    res.status(400).json({ error: "Invalid notification ID" });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(notificationsTable.id, notificationId),
        eq(notificationsTable.recipientId, currentUserId)
      )
    );

  res.sendStatus(204);
});

export default router;
