import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMessagesQueryKey,
  getListConversationsQueryKey,
  type MessageItem,
} from "@workspace/api-client-react";
import { CURRENT_USER_ID } from "@/context/AppContext";

interface WsNewMessageEvent {
  type: "new_message";
  conversationId: number;
  message: MessageItem;
}

type WsEvent = WsNewMessageEvent | { type: "connected"; userId: number };

export function useConversationWebSocket(activeConversationId?: number) {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    const domain = process.env.EXPO_PUBLIC_DOMAIN;
    if (!domain) return;

    const url = `wss://${domain}/api/ws?userId=${CURRENT_USER_ID}`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
      };

      ws.onmessage = (event) => {
        let data: WsEvent;
        try {
          data = JSON.parse(event.data as string) as WsEvent;
        } catch {
          return;
        }

        if (data.type === "new_message") {
          const { conversationId, message } = data;

          queryClient.setQueryData<MessageItem[]>(
            getGetMessagesQueryKey(conversationId),
            (prev) => {
              if (!prev) return [message];
              if (prev.some((m) => m.id === message.id)) return prev;
              return [...prev, message];
            }
          );

          queryClient.invalidateQueries({
            queryKey: getListConversationsQueryKey(),
          });
        }
      };

      ws.onerror = () => {
      };

      ws.onclose = () => {
        wsRef.current = null;
        if (mountedRef.current) {
          reconnectTimer.current = setTimeout(connect, 3000);
        }
      };
    } catch {
    }
  }, [queryClient]);

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);
}
