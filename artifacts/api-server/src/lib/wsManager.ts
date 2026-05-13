import { WebSocketServer, WebSocket } from "ws";
import type { Server as HttpServer } from "http";
import { logger } from "./logger";

const userConnections = new Map<number, Set<WebSocket>>();

export interface WsMessage {
  type: string;
  [key: string]: unknown;
}

export function initWsServer(httpServer: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: "/api/ws" });

  wss.on("connection", (ws, req) => {
    const rawUrl = req.url ?? "";
    const queryString = rawUrl.includes("?") ? rawUrl.slice(rawUrl.indexOf("?")) : "";
    const params = new URLSearchParams(queryString);
    const userId = parseInt(params.get("userId") ?? "1", 10);
    const uid = isNaN(userId) ? 1 : userId;

    if (!userConnections.has(uid)) {
      userConnections.set(uid, new Set());
    }
    userConnections.get(uid)!.add(ws);
    logger.info({ userId: uid }, "WebSocket connected");

    ws.on("close", () => {
      userConnections.get(uid)?.delete(ws);
      if (userConnections.get(uid)?.size === 0) {
        userConnections.delete(uid);
      }
      logger.info({ userId: uid }, "WebSocket disconnected");
    });

    ws.on("error", (err) => {
      logger.warn({ userId: uid, err }, "WebSocket error");
    });

    ws.send(JSON.stringify({ type: "connected", userId: uid }));
  });

  return wss;
}

export function broadcastToUser(userId: number, data: WsMessage): void {
  const conns = userConnections.get(userId);
  if (!conns || conns.size === 0) return;
  const payload = JSON.stringify(data);
  for (const ws of conns) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}
