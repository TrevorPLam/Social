import { Router, type IRouter } from "express";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  conversationParticipantsTable,
  conversationsTable,
  db,
  messagesTable,
} from "@workspace/db";
import { getUserProfile, parseUserId } from "../lib/queryHelpers";
import { broadcastToUser } from "../lib/wsManager";

const router: IRouter = Router();

// GET /conversations
router.get("/conversations", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);

  const participations = await db
    .select()
    .from(conversationParticipantsTable)
    .where(eq(conversationParticipantsTable.userId, currentUserId));

  const convIds = participations.map((p) => p.conversationId);

  if (convIds.length === 0) {
    res.json([]);
    return;
  }

  const summaries = await Promise.all(
    convIds.map(async (convId) => {
      const otherParticipant = await db
        .select()
        .from(conversationParticipantsTable)
        .where(
          and(
            eq(conversationParticipantsTable.conversationId, convId),
            eq(conversationParticipantsTable.userId, currentUserId)
          )
        )
        .then(async () => {
          const all = await db
            .select()
            .from(conversationParticipantsTable)
            .where(eq(conversationParticipantsTable.conversationId, convId));
          return all.find((p) => p.userId !== currentUserId);
        });

      if (!otherParticipant) return null;

      const otherUser = await getUserProfile(otherParticipant.userId, currentUserId);
      if (!otherUser) return null;

      const [lastMsg] = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.conversationId, convId))
        .orderBy(desc(messagesTable.createdAt))
        .limit(1);

      const unreadCount = await db
        .select()
        .from(messagesTable)
        .where(
          and(
            eq(messagesTable.conversationId, convId),
            eq(messagesTable.isRead, false),
            eq(messagesTable.senderId, otherParticipant.userId)
          )
        )
        .then((rows) => rows.length);

      return {
        id: convId,
        otherUser,
        lastMessage: lastMsg?.content ?? null,
        lastMessageTime: lastMsg?.createdAt.toISOString() ?? null,
        unreadCount,
      };
    })
  );

  res.json(summaries.filter(Boolean).sort((a, b) => {
    const aTime = a?.lastMessageTime ?? "";
    const bTime = b?.lastMessageTime ?? "";
    return bTime.localeCompare(aTime);
  }));
});

// POST /conversations  (find-or-create)
router.post("/conversations", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const { otherUserId } = req.body as { otherUserId?: number };

  if (!otherUserId || isNaN(Number(otherUserId))) {
    res.status(400).json({ error: "otherUserId is required" });
    return;
  }
  const otherId = Number(otherUserId);

  // Check if a conversation already exists between these two users
  const myParticipations = await db
    .select()
    .from(conversationParticipantsTable)
    .where(eq(conversationParticipantsTable.userId, currentUserId));

  for (const p of myParticipations) {
    const otherP = await db
      .select()
      .from(conversationParticipantsTable)
      .where(
        and(
          eq(conversationParticipantsTable.conversationId, p.conversationId),
          eq(conversationParticipantsTable.userId, otherId)
        )
      );
    if (otherP.length > 0) {
      // Existing conversation found
      const otherUser = await getUserProfile(otherId, currentUserId);
      const [lastMsg] = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.conversationId, p.conversationId))
        .orderBy(desc(messagesTable.createdAt))
        .limit(1);

      res.status(201).json({
        id: p.conversationId,
        otherUser,
        lastMessage: lastMsg?.content ?? null,
        lastMessageTime: lastMsg?.createdAt.toISOString() ?? null,
        unreadCount: 0,
      });
      return;
    }
  }

  // Create new conversation
  const [conv] = await db
    .insert(conversationsTable)
    .values({})
    .returning();

  await db.insert(conversationParticipantsTable).values([
    { conversationId: conv.id, userId: currentUserId },
    { conversationId: conv.id, userId: otherId },
  ]);

  const otherUser = await getUserProfile(otherId, currentUserId);
  res.status(201).json({
    id: conv.id,
    otherUser,
    lastMessage: null,
    lastMessageTime: null,
    unreadCount: 0,
  });
});

// GET /conversations/:conversationId/messages
router.get("/conversations/:conversationId/messages", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.conversationId)
    ? req.params.conversationId[0]
    : req.params.conversationId;
  const convId = parseInt(raw, 10);
  if (isNaN(convId)) {
    res.status(400).json({ error: "Invalid conversation ID" });
    return;
  }

  const participation = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, convId),
        eq(conversationParticipantsTable.userId, currentUserId)
      )
    );

  if (participation.length === 0) {
    res.status(403).json({ error: "Not a participant" });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, convId))
    .orderBy(desc(messagesTable.createdAt))
    .limit(100);

  res.json(
    messages.reverse().map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      content: m.content,
      isRead: m.isRead,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

// POST /conversations/:conversationId/messages
router.post("/conversations/:conversationId/messages", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.conversationId)
    ? req.params.conversationId[0]
    : req.params.conversationId;
  const convId = parseInt(raw, 10);
  if (isNaN(convId)) {
    res.status(400).json({ error: "Invalid conversation ID" });
    return;
  }

  const participation = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, convId),
        eq(conversationParticipantsTable.userId, currentUserId)
      )
    );

  if (participation.length === 0) {
    res.status(403).json({ error: "Not a participant" });
    return;
  }

  const { content } = req.body as { content?: string };
  if (!content || typeof content !== "string") {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const [msg] = await db
    .insert(messagesTable)
    .values({
      conversationId: convId,
      senderId: currentUserId,
      content: content.trim(),
      isRead: false,
    })
    .returning();

  const msgPayload = {
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    content: msg.content,
    isRead: msg.isRead,
    createdAt: msg.createdAt.toISOString(),
  };

  const allParticipants = await db
    .select()
    .from(conversationParticipantsTable)
    .where(eq(conversationParticipantsTable.conversationId, convId));

  for (const p of allParticipants) {
    broadcastToUser(p.userId, {
      type: "new_message",
      conversationId: convId,
      message: msgPayload,
    });
  }

  res.status(201).json(msgPayload);
});

// PATCH /conversations/:conversationId/read
router.patch("/conversations/:conversationId/read", async (req, res): Promise<void> => {
  const currentUserId = parseUserId(req.headers["x-user-id"] as string | undefined);
  const raw = Array.isArray(req.params.conversationId)
    ? req.params.conversationId[0]
    : req.params.conversationId;
  const convId = parseInt(raw, 10);
  if (isNaN(convId)) {
    res.status(400).json({ error: "Invalid conversation ID" });
    return;
  }

  // Mark all messages NOT sent by current user as read
  await db
    .update(messagesTable)
    .set({ isRead: true })
    .where(
      and(
        eq(messagesTable.conversationId, convId),
        eq(messagesTable.isRead, false)
      )
    );

  res.sendStatus(204);
});

export default router;
