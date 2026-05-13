import React from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useListConversations, type ConversationSummary } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { MessageItem } from "@/components/MessageItem";
import { useConversationWebSocket } from "@/hooks/useConversationWebSocket";

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  useConversationWebSocket();

  const { data: conversations, isLoading, refetch } = useListConversations();

  const totalUnread = (conversations ?? []).reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>
          Messages{totalUnread > 0 ? (
            <Text style={{ color: colors.primary }}> {totalUnread}</Text>
          ) : null}
        </Text>
        <Ionicons name="create-outline" size={24} color={colors.foreground} />
      </View>

      {isLoading && !conversations ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={conversations ?? []}
          keyExtractor={(item: ConversationSummary) => String(item.id)}
          renderItem={({ item }: { item: ConversationSummary }) => (
            <MessageItem
              conversation={item}
              onPress={() =>
                router.push({ pathname: "/chat/[id]", params: { id: String(item.id) } })
              }
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={48}
                color={colors.mutedForeground}
              />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                No messages yet
              </Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Start a conversation with someone you follow
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 24,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: {
    alignItems: "center",
    paddingVertical: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: 21,
  },
});
