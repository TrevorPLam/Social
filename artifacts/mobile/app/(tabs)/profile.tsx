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
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useGetMe, useGetUserPosts, type PostWithMeta } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

type ContentTab = "posts" | "saved" | "highlights";
type MediaFilter = "all" | "photo" | "video" | "text";

const MOODS = [
  { emoji: "🔥", label: "On Fire" },
  { emoji: "😌", label: "Chill" },
  { emoji: "💭", label: "Thoughtful" },
  { emoji: "🎯", label: "Focused" },
  { emoji: "🌙", label: "Low-key" },
  { emoji: "⚡", label: "Hyped" },
];

const VIBE_TAGS = ["Design", "Music", "Travel", "Tech", "Food", "Art"];

function formatStat(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function getPulseScore(me: { postsCount: number; followersCount: number; followingCount: number }): number {
  const base = Math.min(me.followersCount * 0.4 + me.postsCount * 2, 9800);
  return Math.round(base + 120);
}

function getStreakDays(postsCount: number): number {
  return Math.min(Math.floor(postsCount * 1.3) + 3, 99);
}

function PostTile({
  post,
  colors,
  onPress,
  isPinned,
}: {
  post: PostWithMeta;
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
  isPinned?: boolean;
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
        {isPinned && (
          <View style={[styles.pinnedBadge, { backgroundColor: colors.primary }]}>
            <Ionicons name="pin" size={9} color={colors.primaryForeground} />
          </View>
        )}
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
        {isPinned && (
          <View style={[styles.pinnedBadge, { backgroundColor: colors.primary }]}>
            <Ionicons name="pin" size={9} color={colors.primaryForeground} />
          </View>
        )}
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
      onPress={onPress}
      style={[styles.tile, styles.mediaTile, { backgroundColor: colors.muted, borderColor: colors.border }]}
    >
      {isPinned && (
        <View style={[styles.pinnedBadge, { backgroundColor: colors.primary }]}>
          <Ionicons name="pin" size={9} color={colors.primaryForeground} />
        </View>
      )}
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
  const [selectedMood, setSelectedMood] = useState(0);
  const [moodPickerOpen, setMoodPickerOpen] = useState(false);
  const [activeVibes, setActiveVibes] = useState<string[]>(["Design", "Tech"]);

  const { data: me, isLoading } = useGetMe();
  const { data: allPosts } = useGetUserPosts(me?.id ?? 0, {
    query: { enabled: !!me },
  });

  const pinnedPost = useMemo(() => {
    if (!allPosts || allPosts.length === 0) return null;
    return allPosts.reduce((best, p) => (p.likesCount > best.likesCount ? p : best), allPosts[0]);
  }, [allPosts]);

  const sourcePosts = useMemo(() => {
    let base =
      contentTab === "saved"
        ? (allPosts ?? []).filter((p) => p.isBookmarked)
        : contentTab === "highlights"
        ? (allPosts ?? []).filter((p) => p.likesCount > 0).sort((a, b) => b.likesCount - a.likesCount).slice(0, 6)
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

  const pulseScore = getPulseScore(me);
  const streak = getStreakDays(me.postsCount);
  const mood = MOODS[selectedMood];

  const ProfileHeader = (
    <View>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: topPad }]}>
        <View style={{ width: 40 }} />
        <Text style={[styles.topBarHandle, { color: colors.foreground }]}>
          @{me.username}
        </Text>
        <View style={styles.topBarActions}>
          <Pressable onPress={() => router.push("/edit-profile")} hitSlop={10}>
            <Feather name="settings" size={20} color={colors.foreground} />
          </Pressable>
        </View>
      </View>

      {/* Avatar + identity card */}
      <View style={[styles.card, { borderBottomColor: colors.border }]}>
        {/* Mood ring wraps avatar */}
        <Pressable onPress={() => setMoodPickerOpen(!moodPickerOpen)} style={styles.avatarMoodWrap}>
          <View style={[styles.moodRing, { borderColor: colors.primary + "88" }]}>
            <UserAvatar
              color={me.avatarColor}
              initials={me.avatarInitials}
              size={86}
              showRing
              ringColor={colors.storyRing}
            />
          </View>
          <View style={[styles.moodBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={styles.moodEmoji}>{mood.emoji}</Text>
          </View>
        </Pressable>

        {/* Mood picker */}
        {moodPickerOpen && (
          <View style={[styles.moodPicker, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.moodPickerTitle, { color: colors.mutedForeground }]}>Today's vibe</Text>
            <View style={styles.moodGrid}>
              {MOODS.map((m, i) => (
                <Pressable
                  key={i}
                  onPress={() => { setSelectedMood(i); setMoodPickerOpen(false); }}
                  style={[
                    styles.moodOption,
                    i === selectedMood && { backgroundColor: colors.primary + "22", borderColor: colors.primary },
                    { borderColor: i === selectedMood ? colors.primary : colors.border },
                  ]}
                >
                  <Text style={styles.moodOptionEmoji}>{m.emoji}</Text>
                  <Text style={[styles.moodOptionLabel, { color: colors.mutedForeground }]}>{m.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <Text style={[styles.displayName, { color: colors.foreground }]}>{me.displayName}</Text>
        <Text style={[styles.moodLabel, { color: colors.primary }]}>{mood.emoji} {mood.label}</Text>
        {me.bio ? (
          <Text style={[styles.bio, { color: colors.mutedForeground }]}>{me.bio}</Text>
        ) : null}

        {/* Pulse Score + Streak row */}
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" }]}>
            <Ionicons name="pulse" size={13} color={colors.primary} />
            <Text style={[styles.badgeText, { color: colors.primary }]}>
              {formatStat(pulseScore)} Pulse
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: "#FF6B3515", borderColor: "#FF6B3540" }]}>
            <Text style={styles.badgeEmoji}>🔥</Text>
            <Text style={[styles.badgeText, { color: "#FF6B35" }]}>{streak}d streak</Text>
          </View>
        </View>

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
            style={[styles.actionBtn, { backgroundColor: colors.muted, borderColor: colors.border, borderWidth: 1 }]}
          >
            <Text style={[styles.actionBtnText, { color: colors.foreground }]}>Edit profile</Text>
          </Pressable>
          <Pressable
            style={[styles.actionIconBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Feather name="share-2" size={16} color={colors.foreground} />
          </Pressable>
        </View>
      </View>

      {/* Vibes section */}
      <View style={[styles.vibesSection, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>VIBES</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vibesRow}>
          {VIBE_TAGS.map((v) => {
            const active = activeVibes.includes(v);
            return (
              <Pressable
                key={v}
                onPress={() =>
                  setActiveVibes((prev) =>
                    prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
                  )
                }
                style={[
                  styles.vibeChip,
                  active
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: "transparent", borderColor: colors.border },
                ]}
              >
                <Text style={[styles.vibeText, { color: active ? colors.primaryForeground : colors.mutedForeground }]}>
                  {v}
                </Text>
              </Pressable>
            );
          })}
          <Pressable style={[styles.vibeChip, { backgroundColor: "transparent", borderColor: colors.border, borderStyle: "dashed" }]}>
            <Ionicons name="add" size={14} color={colors.mutedForeground} />
          </Pressable>
        </ScrollView>
      </View>

      {/* Pinned post */}
      {pinnedPost && (
        <View style={[styles.pinnedSection, { borderBottomColor: colors.border }]}>
          <View style={styles.pinnedHeader}>
            <Ionicons name="pin" size={13} color={colors.mutedForeground} />
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PINNED POST</Text>
          </View>
          <Pressable
            onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(pinnedPost.id) } })}
            style={[styles.pinnedCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.pinnedAccent, { backgroundColor: colors.primary }]} />
            <View style={styles.pinnedCardBody}>
              <Text style={[styles.pinnedContent, { color: colors.foreground }]} numberOfLines={3}>
                {pinnedPost.content}
              </Text>
              <View style={styles.pinnedMeta}>
                <Ionicons name="heart" size={12} color={colors.likeActive} />
                <Text style={[styles.pinnedMetaText, { color: colors.mutedForeground }]}>
                  {formatStat(pinnedPost.likesCount)} likes
                </Text>
                <Ionicons name="chatbubble-outline" size={12} color={colors.mutedForeground} />
                <Text style={[styles.pinnedMetaText, { color: colors.mutedForeground }]}>
                  {formatStat(pinnedPost.commentsCount)}
                </Text>
              </View>
            </View>
          </Pressable>
        </View>
      )}

      {/* Content tabs */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
        {(["posts", "highlights", "saved"] as ContentTab[]).map((tab) => (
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
              {tab === "posts" ? "Posts" : tab === "highlights" ? "⭐ Top" : "Saved"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Media type filter chips */}
      {contentTab !== "highlights" && (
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
      )}

      {contentTab === "highlights" && (
        <View style={[styles.highlightsBanner, { backgroundColor: colors.primary + "10" }]}>
          <Ionicons name="trophy-outline" size={14} color={colors.primary} />
          <Text style={[styles.highlightsBannerText, { color: colors.primary }]}>
            Your most loved posts
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={sourcePosts}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        key="two-col"
        renderItem={({ item, index }) => (
          <View style={styles.tileCell}>
            <PostTile
              post={item}
              colors={colors}
              isPinned={contentTab === "posts" && index === 0 && item.id === pinnedPost?.id}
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
              name={contentTab === "saved" ? "bookmark-outline" : contentTab === "highlights" ? "trophy-outline" : "albums-outline"}
              size={48}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {contentTab === "saved"
                ? "Nothing saved yet"
                : contentTab === "highlights"
                ? "No highlights yet"
                : "No posts yet"}
            </Text>
            <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>
              {contentTab === "saved"
                ? "Bookmark posts to find them here"
                : contentTab === "highlights"
                ? "Your top posts will appear here"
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
    paddingBottom: 20,
    paddingTop: 4,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarMoodWrap: {
    position: "relative",
    marginBottom: 4,
  },
  moodRing: {
    borderWidth: 3,
    borderRadius: 54,
    padding: 2,
  },
  moodBubble: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  moodEmoji: { fontSize: 14 },
  moodPicker: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  moodPickerTitle: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  moodOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  moodOptionEmoji: { fontSize: 15 },
  moodOptionLabel: { fontSize: 12, fontFamily: "Poppins_400Regular" },
  displayName: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    textAlign: "center",
    marginTop: 2,
  },
  moodLabel: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    marginTop: -4,
  },
  bio: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 12,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeEmoji: { fontSize: 12 },
  badgeText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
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
    marginTop: 4,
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
  vibesSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionLabel: {
    fontSize: 10,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  vibesRow: {
    gap: 8,
    paddingRight: 16,
  },
  vibeChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  vibeText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
  },
  pinnedSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  pinnedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  pinnedCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    overflow: "hidden",
  },
  pinnedAccent: {
    width: 4,
  },
  pinnedCardBody: {
    flex: 1,
    padding: 12,
    gap: 8,
  },
  pinnedContent: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    lineHeight: 19,
  },
  pinnedMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  pinnedMetaText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    marginRight: 6,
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
    fontSize: 13,
  },
  highlightsBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  highlightsBannerText: {
    fontSize: 12,
    fontFamily: "Poppins_500Medium",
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
    position: "relative",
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
  pinnedBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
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
