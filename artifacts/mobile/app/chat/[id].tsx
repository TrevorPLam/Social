import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMessages,
  useSendMessage,
  useMarkConversationRead,
  useListConversations,
  getGetMessagesQueryKey,
  getListConversationsQueryKey,
  type MessageItem,
  type ConversationSummary,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";
import { CURRENT_USER_ID } from "@/context/AppContext";
import { useConversationWebSocket } from "@/hooks/useConversationWebSocket";

function timeLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;
  const queryClient = useQueryClient();
  const [inputText, setInputText] = useState("");
  const flatListRef = useRef<FlatList>(null);

  const convId = parseInt(id ?? "0", 10);

  useConversationWebSocket(convId);

  const { data: messages, isLoading } = useGetMessages(convId, {
    query: { enabled: convId > 0 },
  });

  const { data: conversations } = useListConversations();
  const conversation = (conversations ?? []).find((c: ConversationSummary) => c.id === convId);

  const markReadMutation = useMarkConversationRead({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() }),
    },
  });

  const sendMutation = useSendMessage({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: getGetMessagesQueryKey(convId),
        });
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      },
    },
  });

  useEffect(() => {
    if (convId > 0) {
      markReadMutation.mutate({ conversationId: convId });
    }
  }, [convId]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed || sendMutation.isPending) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMutation.mutate({ conversationId: convId, data: { content: trimmed } });
    setInputText("");
  };

  const otherUser = conversation?.otherUser;

  const renderMessage = ({ item }: { item: MessageItem }) => {
    const isMe = item.senderId === CURRENT_USER_ID;
    return (
      <View style={[styles.messageRow, isMe && styles.messageRowMe]}>
        {!isMe && otherUser && (
          <UserAvatar
            color={otherUser.avatarColor}
            initials={otherUser.avatarInitials}
            size={30}
          />
        )}
        <View
          style={[
            styles.bubble,
            isMe
              ? { backgroundColor: colors.primary }
              : { backgroundColor: colors.muted },
          ]}
        >
          <Text
            style={[
              styles.bubbleText,
              { color: isMe ? colors.primaryForeground : colors.foreground },
            ]}
          >
            {item.content}
          </Text>
        </View>
        {!isMe && (
          <Text style={[styles.timestamp, { color: colors.mutedForeground }]}>
            {timeLabel(item.createdAt)}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 10,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        {otherUser && (
          <UserAvatar
            color={otherUser.avatarColor}
            initials={otherUser.avatarInitials}
            size={36}
          />
        )}
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerName, { color: colors.foreground }]}>
            {otherUser?.displayName ?? "Loading..."}
          </Text>
          {otherUser && (
            <Text style={[styles.headerHandle, { color: colors.mutedForeground }]}>
              @{otherUser.username}
            </Text>
          )}
        </View>
        <Feather name="more-horizontal" size={22} color={colors.foreground} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages ?? []}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderMessage}
            contentContainerStyle={[styles.messageList, { paddingBottom: 8 }]}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: true })
            }
          />
        )}

        {/* Input */}
        <View
          style={[
            styles.inputContainer,
            {
              borderTopColor: colors.border,
              backgroundColor: colors.background,
              paddingBottom: bottomPad > 0 ? bottomPad : 12,
            },
          ]}
        >
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.muted,
                color: colors.foreground,
                fontFamily: "Poppins_400Regular",
              },
            ]}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Message..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            maxLength={500}
          />
          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || sendMutation.isPending}
            style={[
              styles.sendBtn,
              {
                backgroundColor: inputText.trim() ? colors.primary : colors.muted,
              },
            ]}
          >
            <Ionicons
              name="send"
              size={18}
              color={inputText.trim() ? colors.primaryForeground : colors.mutedForeground}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerName: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  headerHandle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  messageList: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 6,
  },
  messageRowMe: { flexDirection: "row-reverse" },
  bubble: {
    maxWidth: "72%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleText: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    lineHeight: 20,
  },
  timestamp: {
    fontSize: 10,
    fontFamily: "Poppins_400Regular",
    marginBottom: 2,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    fontSize: 15,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
