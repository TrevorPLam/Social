import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Pressable,
  Image,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { UserAvatar } from "@/components/UserAvatar";
import { User, Post } from "@/types";

type SearchTab = "posts" | "people";

const POST_IMAGES: Record<string, any> = {
  post1: require("@/assets/images/post1.png"),
  post2: require("@/assets/images/post2.png"),
  post3: require("@/assets/images/post3.png"),
};

function GridPostItem({ post, colors }: { post: Post; colors: any }) {
  if (post.type === "photo" && post.imageAsset) {
    return (
      <Image
        source={POST_IMAGES[post.imageAsset]}
        style={[styles.gridItem, { borderColor: colors.border }]}
        resizeMode="cover"
      />
    );
  }
  const bg =
    post.type === "video"
      ? post.videoThumbnailColor ?? "#1E293B"
      : colors.card;

  return (
    <View style={[styles.gridItem, { backgroundColor: bg, borderColor: colors.border }]}>
      {post.type === "video" ? (
        <Ionicons name="play-circle" size={32} color="rgba(255,255,255,0.8)" />
      ) : (
        <Text style={[styles.gridText, { color: colors.foreground }]} numberOfLines={4}>
          {post.content}
        </Text>
      )}
    </View>
  );
}

function UserResultItem({ user, colors }: { user: User; colors: any }) {
  const [following, setFollowing] = useState(user.isFollowing);
  return (
    <View style={[styles.userRow, { borderBottomColor: colors.border }]}>
      <UserAvatar color={user.avatarColor} initials={user.avatarInitials} size={44} />
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: colors.foreground }]}>{user.displayName}</Text>
        <Text style={[styles.userHandle, { color: colors.mutedForeground }]}>@{user.username}</Text>
      </View>
      <Pressable
        onPress={() => setFollowing((f) => !f)}
        style={[
          styles.followBtn,
          {
            backgroundColor: following ? colors.muted : colors.primary,
            borderColor: following ? colors.border : colors.primary,
          },
        ]}
      >
        <Text
          style={[
            styles.followText,
            { color: following ? colors.foreground : colors.primaryForeground },
          ]}
        >
          {following ? "Following" : "Follow"}
        </Text>
      </Pressable>
    </View>
  );
}

export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const { posts, allUsers } = useApp();
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<SearchTab>("posts");

  const isSearching = query.trim().length > 0;

  const filteredPosts = useMemo(() => {
    if (!isSearching) return posts;
    const q = query.toLowerCase();
    return posts.filter(
      (p) =>
        p.content.toLowerCase().includes(q) ||
        p.user.displayName.toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => t.toLowerCase().includes(q))
    );
  }, [query, posts, isSearching]);

  const filteredUsers = useMemo(() => {
    if (!isSearching) return allUsers;
    const q = query.toLowerCase();
    return allUsers.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
    );
  }, [query, allUsers, isSearching]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Search bar */}
      <View style={[styles.searchContainer, { paddingTop: topPad + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.muted }]}>
          <Feather name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground, fontFamily: "Poppins_400Regular" }]}
            placeholder="Search posts, people, tags..."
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
        <FlatList
          data={posts.filter((p) => p.type === "photo" || p.type === "video")}
          keyExtractor={(item) => item.id}
          numColumns={2}
          renderItem={({ item }) => (
            <Pressable style={styles.gridCell}>
              <GridPostItem post={item} colors={colors} />
            </Pressable>
          )}
          contentContainerStyle={[styles.grid, isWeb ? { paddingBottom: 34 } : undefined]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Explore</Text>
          }
        />
      ) : activeTab === "posts" ? (
        <FlatList
          data={filteredPosts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.searchPostItem, { borderBottomColor: colors.border }]}>
              <View style={styles.searchPostHeader}>
                <UserAvatar color={item.user.avatarColor} initials={item.user.avatarInitials} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.searchPostName, { color: colors.foreground }]}>{item.user.displayName}</Text>
                  <Text style={[styles.searchPostHandle, { color: colors.mutedForeground }]}>@{item.user.username}</Text>
                </View>
                <View style={[styles.typeBadge, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.typeBadgeText, { color: colors.mutedForeground }]}>{item.type}</Text>
                </View>
              </View>
              <Text style={[styles.searchPostContent, { color: colors.foreground }]} numberOfLines={3}>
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
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <UserResultItem user={item} colors={colors} />}
          contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="users" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No people found</Text>
            </View>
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
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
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
