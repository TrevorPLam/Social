import React, { useState } from "react";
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
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetUser,
  useGetUserPosts,
  useToggleFollow,
  useCreateConversation,
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  type PostWithMeta,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

function formatFollowers(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function PostGridItem({ post, colors }: { post: PostWithMeta; colors: any }) {
  const bg = post.type === "video" ? "#1E293B" : colors.card;
  return (
    <Pressable
      style={[styles.gridItem, { backgroundColor: bg, borderColor: colors.border }]}
      onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
    >
      {post.type === "video" ? (
        <Ionicons name="play-circle" size={28} color="rgba(255,255,255,0.8)" />
      ) : post.type === "photo" ? (
        <Ionicons name="image-outline" size={22} color={colors.mutedForeground} />
      ) : (
        <Text style={[styles.gridTextPost, { color: colors.foreground }]} numberOfLines={4}>
          {post.content}
        </Text>
      )}
    </Pressable>
  );
}

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const queryClient = useQueryClient();

  const userId = parseInt(id ?? "0", 10);

  const { data: user, isLoading } = useGetUser(userId, {
    query: { enabled: userId > 0 },
  });

  const { data: userPosts } = useGetUserPosts(userId, {
    query: { enabled: userId > 0 },
  });

  const [localFollowing, setLocalFollowing] = useState<boolean | null>(null);
  const isFollowing = localFollowing !== null ? localFollowing : (user?.isFollowing ?? false);

  const followMutation = useToggleFollow({
    mutation: {
      onSuccess: (data) => {
        setLocalFollowing(data.isFollowing);
        queryClient.invalidateQueries({ queryKey: getGetUserQueryKey(userId) });
        queryClient.invalidateQueries({ queryKey: getSearchUsersQueryKey() });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      },
    },
  });

  const messageMutation = useCreateConversation({
    mutation: {
      onSuccess: (conv) => {
        router.push({ pathname: "/chat/[id]", params: { id: String(conv.id) } });
      },
    },
  });

  if (isLoading || !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            { paddingTop: topPad + 10, borderBottomColor: colors.border, backgroundColor: colors.background },
          ]}
        >
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </Pressable>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loader}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  const ProfileHeader = (
    <View>
      <View style={[styles.profileInfo, { borderBottomColor: colors.border }]}>
        <View style={styles.avatarRow}>
          <UserAvatar
            color={user.avatarColor}
            initials={user.avatarInitials}
            size={80}
            showRing
            ringColor={colors.storyRing}
          />
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>
                {user.postsCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Posts</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>
                {formatFollowers(user.followersCount)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>
                {user.followingCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Following</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.displayName, { color: colors.foreground }]}>
          {user.displayName}
        </Text>
        {user.bio ? (
          <Text style={[styles.bio, { color: colors.mutedForeground }]}>{user.bio}</Text>
        ) : null}

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => followMutation.mutate({ userId })}
            disabled={followMutation.isPending}
            style={[
              styles.followBtn,
              {
                backgroundColor: isFollowing ? colors.muted : colors.primary,
                borderColor: isFollowing ? colors.border : colors.primary,
              },
            ]}
          >
            {followMutation.isPending ? (
              <ActivityIndicator
                size="small"
                color={isFollowing ? colors.foreground : colors.primaryForeground}
              />
            ) : (
              <Text
                style={[
                  styles.followBtnText,
                  { color: isFollowing ? colors.foreground : colors.primaryForeground },
                ]}
              >
                {isFollowing ? "Following" : "Follow"}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => messageMutation.mutate({ data: { otherUserId: userId } })}
            disabled={messageMutation.isPending}
            style={[
              styles.messageBtn,
              { backgroundColor: colors.muted, borderColor: colors.border },
            ]}
          >
            {messageMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.foreground} />
            ) : (
              <Feather name="message-circle" size={16} color={colors.foreground} />
            )}
          </Pressable>
        </View>
      </View>

      {/* Grid header */}
      <View style={[styles.gridHeader, { borderBottomColor: colors.border }]}>
        <Ionicons name="grid-outline" size={22} color={colors.foreground} />
      </View>
    </View>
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
        <Text style={[styles.headerUsername, { color: colors.foreground }]}>
          @{user.username}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={userPosts ?? []}
        keyExtractor={(item) => String(item.id)}
        numColumns={3}
        renderItem={({ item }) => (
          <View style={styles.gridCell}>
            <PostGridItem post={item} colors={colors} />
          </View>
        )}
        ListHeaderComponent={ProfileHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="images-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No posts yet</Text>
          </View>
        }
      />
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
  headerUsername: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  profileInfo: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    marginBottom: 4,
  },
  statsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: { alignItems: "center", gap: 2 },
  statNumber: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
  displayName: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  bio: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  followBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    minHeight: 38,
    justifyContent: "center",
  },
  followBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  messageBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  gridHeader: {
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  gridCell: { flex: 1 / 3, aspectRatio: 1, padding: 1 },
  gridItem: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  gridTextPost: {
    fontSize: 9,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: 13,
  },
  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: "Poppins_400Regular" },
});
