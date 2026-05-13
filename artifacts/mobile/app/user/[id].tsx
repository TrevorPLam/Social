import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Platform,
  ActivityIndicator,
  ScrollView,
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

type MediaFilter = "all" | "photo" | "video" | "text";

function formatStat(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function PostTile({
  post,
  colors,
}: {
  post: PostWithMeta;
  colors: ReturnType<typeof useColors>;
}) {
  if (post.type === "text") {
    return (
      <Pressable
        onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
        style={[
          styles.tile,
          styles.textTile,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.textAccent, { backgroundColor: colors.primary }]} />
        <Text style={[styles.tileText, { color: colors.foreground }]} numberOfLines={5}>
          {post.content}
        </Text>
      </Pressable>
    );
  }

  if (post.type === "video") {
    return (
      <Pressable
        onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
        style={[styles.tile, styles.mediaTile, { backgroundColor: "#111827" }]}
      >
        <View style={styles.playCircle}>
          <Ionicons name="play" size={20} color="#fff" />
        </View>
        <View style={[styles.typePill, { backgroundColor: "rgba(0,0,0,0.6)" }]}>
          <Feather name="video" size={10} color="#fff" />
          <Text style={styles.typePillText}>Video</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
      style={[styles.tile, styles.mediaTile, { backgroundColor: colors.muted, borderColor: colors.border }]}
    >
      <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
      <View style={[styles.typePill, { backgroundColor: colors.primary + "22" }]}>
        <Ionicons name="camera-outline" size={10} color={colors.primary} />
        <Text style={[styles.typePillText, { color: colors.primary }]}>Photo</Text>
      </View>
    </Pressable>
  );
}

const MEDIA_FILTERS: { key: MediaFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "photo", label: "Photos" },
  { key: "video", label: "Videos" },
  { key: "text", label: "Text" },
];

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const queryClient = useQueryClient();

  const userId = parseInt(id ?? "0", 10);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");

  const { data: user, isLoading } = useGetUser(userId, {
    query: { enabled: userId > 0 },
  });

  const { data: allPosts } = useGetUserPosts(userId, {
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

  const filteredPosts = useMemo(() => {
    const posts = allPosts ?? [];
    if (mediaFilter === "all") return posts;
    return posts.filter((p) => p.type === mediaFilter);
  }, [allPosts, mediaFilter]);

  if (isLoading || !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.topBar,
            { paddingTop: topPad, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
          ]}
        >
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </Pressable>
        </View>
        <View style={styles.loader}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  const ProfileHeader = (
    <View>
      {/* Card */}
      <View style={[styles.card, { borderBottomColor: colors.border }]}>
        <UserAvatar
          color={user.avatarColor}
          initials={user.avatarInitials}
          size={88}
          showRing
          ringColor={colors.storyRing}
        />
        <Text style={[styles.displayName, { color: colors.foreground }]}>{user.displayName}</Text>
        <Text style={[styles.handle, { color: colors.mutedForeground }]}>@{user.username}</Text>

        {user.bio ? (
          <Text style={[styles.bio, { color: colors.mutedForeground }]}>{user.bio}</Text>
        ) : null}

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{formatStat(user.postsCount)}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>posts</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{formatStat(user.followersCount)}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>followers</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{formatStat(user.followingCount)}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>following</Text>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => followMutation.mutate({ userId })}
            disabled={followMutation.isPending}
            style={[
              styles.actionBtn,
              {
                backgroundColor: isFollowing ? colors.muted : colors.primary,
                borderWidth: isFollowing ? 1 : 0,
                borderColor: colors.border,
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
                  styles.actionBtnText,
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
              styles.actionIconBtn,
              { backgroundColor: colors.muted, borderColor: colors.border },
            ]}
          >
            {messageMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.foreground} />
            ) : (
              <Feather name="message-circle" size={18} color={colors.foreground} />
            )}
          </Pressable>
        </View>
      </View>

      {/* Media filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {MEDIA_FILTERS.map((f) => {
          const active = mediaFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setMediaFilter(f.key)}
              style={[
                styles.chip,
                active
                  ? { backgroundColor: colors.foreground }
                  : { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.background : colors.mutedForeground },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Sticky back header */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: topPad,
            borderBottomColor: colors.border,
            borderBottomWidth: StyleSheet.hairlineWidth,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: colors.foreground }]} numberOfLines={1}>
          {user.displayName}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        key="two-col"
        renderItem={({ item }) => (
          <View style={styles.tileCell}>
            <PostTile post={item} colors={colors} />
          </View>
        )}
        ListHeaderComponent={ProfileHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          isWeb ? { paddingBottom: 40 } : { paddingBottom: insets.bottom + 40 },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="albums-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {mediaFilter === "all" ? "No posts yet" : `No ${mediaFilter} posts`}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  backBtn: { width: 40 },
  topBarTitle: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    textAlign: "center",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 20,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  displayName: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    textAlign: "center",
    marginTop: 4,
  },
  handle: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    marginTop: -4,
  },
  bio: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 12,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  statPill: { alignItems: "center", paddingHorizontal: 18, gap: 1 },
  statDivider: { width: 1, height: 28 },
  statNum: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
  },
  statLbl: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
    alignSelf: "stretch",
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42,
  },
  actionBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  actionIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chips: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    fontWeight: "500",
  },
  listContent: { flexGrow: 1 },
  tileCell: { flex: 1, padding: 3, paddingHorizontal: 4 },
  tile: {
    borderRadius: 12,
    overflow: "hidden",
    aspectRatio: 1,
  },
  mediaTile: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    position: "relative",
  },
  textTile: {
    flexDirection: "row",
    borderWidth: StyleSheet.hairlineWidth,
  },
  textAccent: {
    width: 4,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  tileText: {
    flex: 1,
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    lineHeight: 16,
    padding: 10,
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  typePill: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typePillText: {
    fontSize: 10,
    fontFamily: "Poppins_400Regular",
    color: "#fff",
  },
  empty: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Poppins_500Medium",
  },
});
