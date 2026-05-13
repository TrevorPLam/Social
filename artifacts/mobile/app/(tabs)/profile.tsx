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
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useGetMe, useGetUserPosts, type PostWithMeta } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

type ContentTab = "posts" | "saved";
type MediaFilter = "all" | "photo" | "video" | "text";

function formatStat(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function PostTile({
  post,
  colors,
  onPress,
}: {
  post: PostWithMeta;
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
}) {
  if (post.type === "text") {
    return (
      <Pressable
        onPress={onPress}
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
      <Pressable onPress={onPress} style={[styles.tile, styles.mediaTile, { backgroundColor: "#111827" }]}>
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

  // photo
  return (
    <Pressable
      onPress={onPress}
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

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const [contentTab, setContentTab] = useState<ContentTab>("posts");
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");

  const { data: me, isLoading } = useGetMe();
  const { data: allPosts } = useGetUserPosts(me?.id ?? 0, {
    query: { enabled: !!me },
  });

  const sourcePosts = useMemo(() => {
    const base = contentTab === "saved"
      ? (allPosts ?? []).filter((p) => p.isBookmarked)
      : (allPosts ?? []);
    if (mediaFilter === "all") return base;
    return base.filter((p) => p.type === mediaFilter);
  }, [allPosts, contentTab, mediaFilter]);

  if (isLoading || !me) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ActivityIndicator style={{ marginTop: 120 }} color={colors.primary} size="large" />
      </View>
    );
  }

  const ProfileHeader = (
    <View>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: topPad }]}>
        <View style={{ width: 40 }} />
        <Text style={[styles.topBarHandle, { color: colors.foreground }]}>
          @{me.username}
        </Text>
        <View style={styles.topBarActions}>
          <Pressable onPress={() => router.push("/compose")} hitSlop={10}>
            <Feather name="plus-square" size={22} color={colors.foreground} />
          </Pressable>
        </View>
      </View>

      {/* Card */}
      <View style={[styles.card, { borderBottomColor: colors.border }]}>
        <UserAvatar
          color={me.avatarColor}
          initials={me.avatarInitials}
          size={88}
          showRing
          ringColor={colors.storyRing}
        />
        <Text style={[styles.displayName, { color: colors.foreground }]}>{me.displayName}</Text>
        {me.bio ? (
          <Text style={[styles.bio, { color: colors.mutedForeground }]}>{me.bio}</Text>
        ) : null}

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{formatStat(me.postsCount)}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>posts</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{formatStat(me.followersCount)}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>followers</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statPill}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{formatStat(me.followingCount)}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>following</Text>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => router.push("/edit-profile")}
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.actionBtnText, { color: colors.primaryForeground }]}>Edit profile</Text>
          </Pressable>
          <Pressable
            style={[styles.actionIconBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Feather name="share-2" size={16} color={colors.foreground} />
          </Pressable>
        </View>
      </View>

      {/* Content tabs */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
        {(["posts", "saved"] as ContentTab[]).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => { setContentTab(tab); setMediaFilter("all"); }}
            style={[
              styles.tabBtn,
              contentTab === tab && { borderBottomColor: colors.foreground, borderBottomWidth: 2 },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                {
                  color: contentTab === tab ? colors.foreground : colors.mutedForeground,
                  fontFamily: contentTab === tab ? "Poppins_600SemiBold" : "Poppins_400Regular",
                },
              ]}
            >
              {tab === "posts" ? "Posts" : "Saved"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Media type filter chips */}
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
      <FlatList
        data={sourcePosts}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        key="two-col"
        renderItem={({ item }) => (
          <View style={styles.tileCell}>
            <PostTile
              post={item}
              colors={colors}
              onPress={() =>
                router.push({ pathname: "/post/[id]", params: { id: String(item.id) } })
              }
            />
          </View>
        )}
        ListHeaderComponent={ProfileHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          isWeb ? { paddingBottom: 84 } : { paddingBottom: insets.bottom + 84 },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name={contentTab === "saved" ? "bookmark-outline" : "albums-outline"}
              size={48}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {contentTab === "saved" ? "Nothing saved yet" : "No posts yet"}
            </Text>
            <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>
              {contentTab === "saved"
                ? "Bookmark posts to find them here"
                : "Share your first moment with Pulse"}
            </Text>
            {contentTab === "posts" && (
              <Pressable
                onPress={() => router.push("/compose")}
                style={[styles.composeBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.composeBtnText, { color: colors.primaryForeground }]}>
                  Create post
                </Text>
              </Pressable>
            )}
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
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  topBarHandle: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  topBarActions: { width: 40, alignItems: "flex-end" },
  card: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 8,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  displayName: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    textAlign: "center",
    marginTop: 4,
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
    marginTop: 6,
    gap: 0,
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
    textTransform: "lowercase",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
    alignSelf: "stretch",
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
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
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: {
    fontSize: 14,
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
    paddingHorizontal: 40,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    textAlign: "center",
  },
  emptyHint: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  composeBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  composeBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
});
