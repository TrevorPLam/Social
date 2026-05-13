import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import type { ConversationSummary } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

interface MessageItemProps {
  conversation: ConversationSummary;
  onPress: () => void;
}

export function MessageItem({ conversation, onPress }: MessageItemProps) {
  const colors = useColors();
  const hasUnread = conversation.unreadCount > 0;
  const { otherUser } = conversation;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: pressed ? colors.muted : colors.background },
      ]}
    >
      <View style={styles.avatarWrapper}>
        <UserAvatar
          color={otherUser.avatarColor}
          initials={otherUser.avatarInitials}
          size={50}
        />
        {hasUnread && (
          <View style={[styles.onlineDot, { backgroundColor: colors.primary }]} />
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[
              styles.name,
              {
                color: colors.foreground,
                fontFamily: hasUnread ? "Poppins_600SemiBold" : "Poppins_500Medium",
              },
            ]}
          >
            {otherUser.displayName}
          </Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>
            {timeAgo(conversation.lastMessageTime)}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.preview,
              {
                color: hasUnread ? colors.foreground : colors.mutedForeground,
                fontFamily: hasUnread ? "Poppins_500Medium" : "Poppins_400Regular",
                flex: 1,
              },
            ]}
          >
            {conversation.lastMessage ?? "No messages yet"}
          </Text>
          {hasUnread && (
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={styles.badgeText}>{conversation.unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  avatarWrapper: { position: "relative" },
  onlineDot: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    borderWidth: 2,
    borderColor: "transparent",
  },
  content: { flex: 1, gap: 3 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  name: { fontSize: 15 },
  time: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  preview: { fontSize: 13 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
});
