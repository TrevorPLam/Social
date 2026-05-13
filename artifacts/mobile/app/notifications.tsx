import React, { useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  getGetNotificationsQueryKey,
  getGetNotificationUnreadCountQueryKey,
  type NotificationItem,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function notificationText(n: NotificationItem): string {
  if (n.type === "like") return "liked your post";
  if (n.type === "comment") return "commented on your post";
  if (n.type === "follow") return "started following you";
  return "interacted with your content";
}

function notificationIcon(type: string, colors: any): React.ReactNode {
  if (type === "like") {
    return <Ionicons name="heart" size={16} color={colors.likeActive} />;
  }
  if (type === "comment") {
    return <Ionicons name="chatbubble" size={16} color={colors.primary} />;
  }
  return <Ionicons name="person-add" size={16} color="#10B981" />;
}

function NotificationRow({
  item,
  colors,
  onPress,
}: {
  item: NotificationItem;
  colors: any;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.row,
        {
          borderBottomColor: colors.border,
          backgroundColor: item.isRead ? colors.background : colors.primary + "0A",
        },
      ]}
    >
      {/* Unread dot */}
      {!item.isRead && (
        <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
      )}

      {/* Avatar + type icon */}
      <View style={styles.avatarWrapper}>
        {item.actor && (
          <UserAvatar
            color={item.actor.avatarColor}
            initials={item.actor.avatarInitials}
            size={44}
          />
        )}
        <View
          style={[
            styles.typeIcon,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          {notificationIcon(item.type, colors)}
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={[styles.body, { color: colors.foreground }]}>
          <Text style={styles.actorName}>{item.actor?.displayName ?? "Someone"}</Text>
          {" "}
          <Text style={{ color: colors.mutedForeground }}>{notificationText(item)}</Text>
        </Text>
        {item.postPreview ? (
          <Text
            style={[styles.preview, { color: colors.mutedForeground }]}
            numberOfLines={1}
          >
            "{item.postPreview}"
          </Text>
        ) : null}
        <Text style={[styles.time, { color: colors.mutedForeground }]}>
          {timeAgo(item.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const queryClient = useQueryClient();

  const { data: notifications, isLoading, refetch } = useGetNotifications();

  const markAllRead = useMarkAllNotificationsRead({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetNotificationUnreadCountQueryKey() });
      },
    },
  });

  const markOneRead = useMarkNotificationRead({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetNotificationUnreadCountQueryKey() });
      },
    },
  });

  const handleMarkAllRead = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    markAllRead.mutate();
  }, [markAllRead]);

  const handleNotificationPress = useCallback(
    (n: NotificationItem) => {
      if (!n.isRead) {
        markOneRead.mutate({ notificationId: n.id });
      }
      if (n.postId) {
        router.push({ pathname: "/post/[id]", params: { id: String(n.postId) } });
      } else if (n.actor) {
        router.push({ pathname: "/user/[id]", params: { id: String(n.actor.id) } });
      }
    },
    [markOneRead]
  );

  const unreadCount = (notifications ?? []).filter((n) => !n.isRead).length;

  const renderItem = useCallback(
    ({ item }: { item: NotificationItem }) => (
      <NotificationRow
        item={item}
        colors={colors}
        onPress={() => handleNotificationPress(item)}
      />
    ),
    [colors, handleNotificationPress]
  );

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Notifications
          {unreadCount > 0 ? (
            <Text style={{ color: colors.primary }}> {unreadCount}</Text>
          ) : null}
        </Text>
        {unreadCount > 0 ? (
          <Pressable onPress={handleMarkAllRead} disabled={markAllRead.isPending} hitSlop={8}>
            <Text style={[styles.markAllText, { color: colors.primary }]}>Mark all read</Text>
          </Pressable>
        ) : (
          <View style={{ width: 80 }} />
        )}
      </View>

      {isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={notifications ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={isLoading}
          contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="notifications-outline"
                size={52}
                color={colors.mutedForeground}
              />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                All caught up
              </Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                When someone likes or comments on your posts, you'll see it here.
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
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
  },
  markAllText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    textAlign: "right",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    position: "relative",
  },
  unreadDot: {
    position: "absolute",
    left: 5,
    top: "50%",
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: -3,
  },
  avatarWrapper: {
    position: "relative",
    width: 44,
    height: 44,
  },
  typeIcon: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 3,
  },
  body: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    lineHeight: 20,
  },
  actorName: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  preview: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    fontStyle: "italic",
  },
  time: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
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
