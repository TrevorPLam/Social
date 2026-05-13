import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  useSearchUsers,
  useGetFeed,
  useGetTrendingHashtags,
  useToggleFollow,
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  type UserProfile,
  type PostWithMeta,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

type SearchTab = "posts" | "people";

const HASHTAG_RE = /^#[a-zA-Z0-9_]+$/;

function UserResultItem({ user, colors }: { user: UserProfile; colors: ReturnType<typeof useColors> }) {
  const queryClient = useQueryClient();
  const [localFollowing, setLocalFollowing] = useState(user.isFollowing);

  const followMutation = useToggleFollow({
    mutation: {
      onSuccess: (data) => {
        setLocalFollowing(data.isFollowing);
        queryClient.invalidateQueries({ queryKey: getSearchUsersQueryKey() });
      },
    },
  });

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/user/[id]", params: { id: String(user.id) } })}
      style={[styles.userRow, { borderBottomColor: colors.border }]}
    >
      <UserAvatar color={user.avatarColor} initials={user.avatarInitials} size={44} />
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: colors.foreground }]}>{user.displayName}</Text>
        <Text style={[styles.userHandle, { color: colors.mutedForeground }]}>@{user.username}</Text>
      </View>
      <Pressable
        onPress={() => followMutation.mutate({ userId: user.id })}
        disabled={followMutation.isPending}
        style={[
          styles.followBtn,
          {
            backgroundColor: localFollowing ? colors.muted : colors.primary,
            borderColor: localFollowing ? colors.border : colors.primary,
          },
        ]}
      >
        <Text
          style={[
            styles.followText,
            { color: localFollowing ? colors.foreground : colors.primaryForeground },
          ]}
        >
          {localFollowing ? "Following" : "Follow"}
        </Text>
      </Pressable>
    </Pressable>
  );
}

function PostTile({ post, colors }: { post: PostWithMeta; colors: ReturnType<typeof useColors> }) {
  return (
    <Pressable
      style={styles.gridCell}
      onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
    >
      <View
        style={[
          styles.gridItem,
          {
            backgroundColor: post.type === "video" ? "#111827" : colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        {post.type === "video" ? (
          <>
            <View style={styles.playCircle}>
              <Ionicons name="play" size={18} color="#fff" />
            </View>
            <View style={[styles.typePill, { backgroundColor: "rgba(0,0,0,0.55)" }]}>
              <Feather name="video" size={9} color="#fff" />
              <Text style={styles.typePillText}>Video</Text>
            </View>
          </>
        ) : post.type === "photo" ? (
          <>
            <Ionicons name="image-outline" size={26} color={colors.mutedForeground} />
            <View style={[styles.typePill, { backgroundColor: colors.primary + "22" }]}>
              <Ionicons name="camera-outline" size={9} color={colors.primary} />
              <Text style={[styles.typePillText, { color: colors.primary }]}>Photo</Text>
            </View>
          </>
        ) : (
          <>
            <View style={[styles.textAccent, { backgroundColor: colors.primary }]} />
            <Text style={[styles.gridText, { color: colors.foreground }]} numberOfLines={5}>
              {post.content}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const params = useLocalSearchParams<{ hashtag?: string }>();

  const [query, setQuery] = useState(params.hashtag ?? "");
  const [activeTab, setActiveTab] = useState<SearchTab>("posts");

  useEffect(() => {
    if (params.hashtag) {
      setQuery(params.hashtag);
      setActiveTab("posts");
    }
  }, [params.hashtag]);

  const isSearching = query.trim().length > 0;
  const isHashtagSearch = HASHTAG_RE.test(query.trim());
  const hashtagValue = isHashtagSearch ? query.trim().replace(/^#/, "") : "";

  const { data: trendingHashtags, isLoading: trendingLoading } = useGetTrendingHashtags({
    query: { enabled: !isSearching },
  });

  const { data: allPosts, isLoading: feedLoading } = useGetFeed(undefined, {
    query: { enabled: !isSearching || isHashtagSearch },
  });

  const { data: hashtagPosts, isLoading: hashtagLoading } = useGetFeed(
    { hashtag: hashtagValue },
    { query: { enabled: isHashtagSearch && hashtagValue.length > 0 } }
  );

  const { data: allUsers, isLoading: usersLoading } = useSearchUsers(
    isSearching && !isHashtagSearch ? { q: query } : undefined,
  );

  const filteredPosts = useMemo(() => {
    if (isHashtagSearch) return hashtagPosts ?? [];
    if (!isSearching || !allPosts) return allPosts ?? [];
    const q = query.toLowerCase();
    return allPosts.filter(
      (p) => p.content.toLowerCase().includes(q) || p.user.displayName.toLowerCase().includes(q)
    );
  }, [query, allPosts, hashtagPosts, isSearching, isHashtagSearch]);

  const gridPosts = allPosts ?? [];

  const isLoading = isHashtagSearch ? hashtagLoading : feedLoading;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Search bar */}
      <View
        style={[
          styles.searchContainer,
          {
            paddingTop: topPad + 12,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={[styles.searchBar, { backgroundColor: colors.muted }]}>
          <Feather
            name={isHashtagSearch ? "hash" : "search"}
            size={18}
            color={isHashtagSearch ? colors.primary : colors.mutedForeground}
          />
          <TextInput
            style={[
              styles.searchInput,
              {
                color: isHashtagSearch ? colors.primary : colors.foreground,
                fontFamily: isHashtagSearch ? "Poppins_600SemiBold" : "Poppins_400Regular",
              },
            ]}
            placeholder="Search posts, people, or #hashtags"
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        {isSearching && !isHashtagSearch && (
          <View style={styles.tabRow}>
            {(["posts", "people"] as SearchTab[]).map((tab) => (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[
                  styles.tabBtn,
                  activeTab === tab && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color: activeTab === tab ? colors.primary : colors.mutedForeground,
                      fontFamily: activeTab === tab ? "Poppins_600SemiBold" : "Poppins_400Regular",
                    },
                  ]}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Hashtag search result banner */}
      {isHashtagSearch && (
        <View style={[styles.hashtagBanner, { backgroundColor: colors.primary + "12", borderBottomColor: colors.border }]}>
          <Ionicons name="trending-up-outline" size={16} color={colors.primary} />
          <Text style={[styles.hashtagBannerText, { color: colors.primary }]}>
            #{hashtagValue}
          </Text>
          <Text style={[styles.hashtagBannerCount, { color: colors.mutedForeground }]}>
            {isLoading ? "…" : `${filteredPosts.length} post${filteredPosts.length !== 1 ? "s" : ""}`}
          </Text>
        </View>
      )}

      {/* Content */}
      {!isSearching ? (
        feedLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={gridPosts}
            keyExtractor={(item) => String(item.id)}
            numColumns={2}
            key="two-col"
            renderItem={({ item }) => <PostTile post={item} colors={colors} />}
            contentContainerStyle={[styles.grid, isWeb ? { paddingBottom: 84 } : { paddingBottom: insets.bottom + 84 }]}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Explore</Text>
                {/* Trending hashtags */}
                {trendingHashtags && trendingHashtags.length > 0 && (
                  <View style={styles.trendingSection}>
                    <View style={styles.trendingHeader}>
                      <Ionicons name="trending-up-outline" size={16} color={colors.primary} />
                      <Text style={[styles.trendingTitle, { color: colors.foreground }]}>Trending</Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trendingChips}>
                      {trendingHashtags.map((item) => (
                        <Pressable
                          key={item.tag}
                          onPress={() => setQuery(`#${item.tag}`)}
                          style={[styles.trendingChip, { backgroundColor: colors.muted, borderColor: colors.border }]}
                        >
                          <Text style={[styles.trendingChipTag, { color: colors.foreground }]}>
                            #{item.tag}
                          </Text>
                          <Text style={[styles.trendingChipCount, { color: colors.mutedForeground }]}>
                            {item.count}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="albums-outline" size={44} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No posts yet</Text>
              </View>
            }
          />
        )
      ) : isHashtagSearch ? (
        isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredPosts}
            keyExtractor={(item) => String(item.id)}
            numColumns={2}
            key="two-col-ht"
            renderItem={({ item }) => <PostTile post={item} colors={colors} />}
            contentContainerStyle={[styles.grid, isWeb ? { paddingBottom: 84 } : { paddingBottom: insets.bottom + 84 }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="pricetag-outline" size={44} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  No posts tagged #{hashtagValue}
                </Text>
              </View>
            }
          />
        )
      ) : activeTab === "posts" ? (
        <FlatList
          data={filteredPosts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(item.id) } })}
              style={[styles.searchPostItem, { borderBottomColor: colors.border }]}
            >
              <View style={styles.searchPostHeader}>
                <UserAvatar color={item.user.avatarColor} initials={item.user.avatarInitials} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.searchPostName, { color: colors.foreground }]}>
                    {item.user.displayName}
                  </Text>
                  <Text style={[styles.searchPostHandle, { color: colors.mutedForeground }]}>
                    @{item.user.username}
                  </Text>
                </View>
                <View style={[styles.typeBadge, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.typeBadgeText, { color: colors.mutedForeground }]}>
                    {item.type}
                  </Text>
                </View>
              </View>
              <Text style={[styles.searchPostContent, { color: colors.foreground }]} numberOfLines={3}>
                {item.content}
              </Text>
            </Pressable>
          )}
          contentContainerStyle={isWeb ? { paddingBottom: 84 } : { paddingBottom: insets.bottom + 84 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="search" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No posts found</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={allUsers ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <UserResultItem user={item} colors={colors} />}
          contentContainerStyle={isWeb ? { paddingBottom: 84 } : { paddingBottom: insets.bottom + 84 }}
          ListEmptyComponent={
            usersLoading ? (
              <View style={styles.loader}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <View style={styles.empty}>
                <Feather name="users" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No people found</Text>
              </View>
            )
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchContainer: {
    paddingHorizontal: 16,
    paddingBottom: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: { fontSize: 14 },
  hashtagBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  hashtagBannerText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    flex: 1,
  },
  hashtagBannerCount: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  trendingSection: {
    paddingBottom: 12,
    gap: 10,
  },
  trendingHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
  },
  trendingTitle: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  trendingChips: {
    paddingHorizontal: 14,
    gap: 8,
  },
  trendingChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  trendingChipTag: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  trendingChipCount: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
  },
  grid: { paddingHorizontal: 4, paddingTop: 4 },
  gridCell: { flex: 1, padding: 3 },
  gridItem: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    position: "relative",
  },
  textAccent: {
    width: 4,
    alignSelf: "stretch",
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  gridText: {
    flex: 1,
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    lineHeight: 16,
    padding: 10,
  },
  playCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  typePill: {
    position: "absolute",
    bottom: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 7,
  },
  typePillText: {
    fontSize: 9,
    fontFamily: "Poppins_400Regular",
    color: "#fff",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 60 },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  userInfo: { flex: 1 },
  userName: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  userHandle: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    marginTop: 2,
  },
  followBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  followText: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  searchPostItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  searchPostHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchPostName: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  searchPostHandle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
  searchPostContent: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    lineHeight: 21,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    textTransform: "capitalize",
  },
  empty: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Poppins_400Regular",
  },
});
