import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  useSearchUsers,
  useGetFeed,
  useToggleFollow,
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  type UserProfile,
  type PostWithMeta,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

type SearchTab = "posts" | "people";

function UserResultItem({ user, colors }: { user: UserProfile; colors: any }) {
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
    <View style={[styles.userRow, { borderBottomColor: colors.border }]}>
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
    </View>
  );
}

function PostGridItem({ post, colors }: { post: PostWithMeta; colors: any }) {
  const bg = post.type === "video" ? "#1E293B" : colors.card;
  return (
    <View style={[styles.gridItem, { backgroundColor: bg, borderColor: colors.border }]}>
      {post.type === "video" ? (
        <Ionicons name="play-circle" size={32} color="rgba(255,255,255,0.8)" />
      ) : post.type === "photo" ? (
        <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
      ) : (
        <Text style={[styles.gridText, { color: colors.foreground }]} numberOfLines={4}>
          {post.content}
        </Text>
      )}
    </View>
  );
}

export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<SearchTab>("posts");

  const isSearching = query.trim().length > 0;

  const { data: allPosts, isLoading: feedLoading } = useGetFeed();
  const { data: allUsers, isLoading: usersLoading } = useSearchUsers(
    isSearching ? { q: query } : undefined
  );
  const { data: gridPosts } = useGetFeed();

  const filteredPosts = useMemo(() => {
    if (!isSearching || !allPosts) return allPosts ?? [];
    const q = query.toLowerCase();
    return allPosts.filter(
      (p) => p.content.toLowerCase().includes(q) || p.user.displayName.toLowerCase().includes(q)
    );
  }, [query, allPosts, isSearching]);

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
          <Feather name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground, fontFamily: "Poppins_400Regular" }]}
            placeholder="Search posts, people..."
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        {isSearching && (
          <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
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

      {/* Content */}
      {!isSearching ? (
        feedLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={(gridPosts ?? []).filter((p) => p.type === "photo" || p.type === "video")}
            keyExtractor={(item) => String(item.id)}
            numColumns={2}
            renderItem={({ item }) => (
              <Pressable
                style={styles.gridCell}
                onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(item.id) } })}
              >
                <PostGridItem post={item} colors={colors} />
              </Pressable>
            )}
            contentContainerStyle={[styles.grid, isWeb ? { paddingBottom: 34 } : undefined]}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Explore</Text>
            }
          />
        )
      ) : activeTab === "posts" ? (
        <FlatList
          data={filteredPosts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={[styles.searchPostItem, { borderBottomColor: colors.border }]}>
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
              <Text
                style={[styles.searchPostContent, { color: colors.foreground }]}
                numberOfLines={3}
              >
                {item.content}
              </Text>
            </View>
          )}
          contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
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
          contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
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
  sectionTitle: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  grid: { paddingHorizontal: 2 },
  gridCell: { flex: 1, padding: 2 },
  gridItem: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  gridText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: 16,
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
