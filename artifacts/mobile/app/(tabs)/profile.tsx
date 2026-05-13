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
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useGetMe, useGetUserPosts, type PostWithMeta } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

type ProfileTab = "grid" | "bookmarks";

function formatFollowers(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function PostGridItem({ post, colors }: { post: PostWithMeta; colors: any }) {
  const bg = post.type === "video" ? "#1E293B" : colors.card;
  return (
    <View style={[styles.gridItem, { backgroundColor: bg, borderColor: colors.border }]}>
      {post.type === "video" ? (
        <Ionicons name="play-circle" size={28} color="rgba(255,255,255,0.8)" />
      ) : post.type === "photo" ? (
        <Ionicons name="image-outline" size={22} color={colors.mutedForeground} />
      ) : (
        <Text style={[styles.gridTextPost, { color: colors.foreground }]} numberOfLines={4}>
          {post.content}
        </Text>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const [activeTab, setActiveTab] = useState<ProfileTab>("grid");

  const { data: currentUser, isLoading } = useGetMe();
  const { data: myPosts } = useGetUserPosts(currentUser?.id ?? 0, {
    query: { enabled: !!currentUser },
  });

  const displayedPosts = activeTab === "grid"
    ? (myPosts ?? [])
    : (myPosts ?? []).filter((p) => p.isBookmarked);

  if (isLoading || !currentUser) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ActivityIndicator style={{ marginTop: 100 }} color={colors.primary} size="large" />
      </View>
    );
  }

  const Header = (
    <View>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: topPad, borderBottomColor: colors.border }]}>
        <Text style={[styles.username, { color: colors.foreground }]}>@{currentUser.username}</Text>
        <View style={styles.topBarRight}>
          <Pressable onPress={() => router.push("/compose")} hitSlop={8}>
            <Feather name="plus-square" size={24} color={colors.foreground} />
          </Pressable>
          <Feather name="menu" size={24} color={colors.foreground} />
        </View>
      </View>

      {/* Profile info */}
      <View style={[styles.profileInfo, { borderBottomColor: colors.border }]}>
        <View style={styles.avatarRow}>
          <UserAvatar
            color={currentUser.avatarColor}
            initials={currentUser.avatarInitials}
            size={80}
            showRing
            ringColor={colors.storyRing}
          />
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>
                {currentUser.postsCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Posts</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>
                {formatFollowers(currentUser.followersCount)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>
                {currentUser.followingCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Following</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.displayName, { color: colors.foreground }]}>
          {currentUser.displayName}
        </Text>
        <Text style={[styles.bio, { color: colors.mutedForeground }]}>{currentUser.bio}</Text>

        <View style={styles.profileActions}>
          <Pressable
            onPress={() => router.push("/edit-profile")}
            style={[styles.editBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Text style={[styles.editBtnText, { color: colors.foreground }]}>Edit profile</Text>
          </Pressable>
          <Pressable
            style={[styles.shareBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Feather name="share-2" size={16} color={colors.foreground} />
          </Pressable>
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
        <Pressable
          style={[
            styles.tabBtn,
            activeTab === "grid" && { borderBottomColor: colors.foreground, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab("grid")}
        >
          <Ionicons
            name="grid-outline"
            size={22}
            color={activeTab === "grid" ? colors.foreground : colors.mutedForeground}
          />
        </Pressable>
        <Pressable
          style={[
            styles.tabBtn,
            activeTab === "bookmarks" && {
              borderBottomColor: colors.foreground,
              borderBottomWidth: 2,
            },
          ]}
          onPress={() => setActiveTab("bookmarks")}
        >
          <Ionicons
            name="bookmark-outline"
            size={22}
            color={activeTab === "bookmarks" ? colors.foreground : colors.mutedForeground}
          />
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={displayedPosts}
        keyExtractor={(item) => String(item.id)}
        numColumns={3}
        renderItem={({ item }) => (
          <Pressable
            style={styles.gridCell}
            onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(item.id) } })}
          >
            <PostGridItem post={item} colors={colors} />
          </Pressable>
        )}
        ListHeaderComponent={Header}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name={activeTab === "grid" ? "images-outline" : "bookmark-outline"}
              size={44}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {activeTab === "grid" ? "No posts yet" : "No saved posts"}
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
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  username: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
  },
  topBarRight: { flexDirection: "row", gap: 16 },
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
  profileActions: { flexDirection: "row", gap: 10, marginTop: 6 },
  editBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  editBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  shareBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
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
