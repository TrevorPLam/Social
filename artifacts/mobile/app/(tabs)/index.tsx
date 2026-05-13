import React, { useCallback } from "react";
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  Platform,
  useColorScheme,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetFeed,
  useGetMe,
  useGetStories,
  useToggleLike,
  useToggleBookmark,
  useGetNotificationUnreadCount,
  getGetFeedQueryKey,
  type PostWithMeta,
  type GetFeedMediaType,
  type GetFeedAudience,
} from "@workspace/api-client-react";
import { router } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { PostCard } from "@/components/PostCard";
import { StoryRow } from "@/components/StoryRow";
import { FilterBar } from "@/components/FilterBar";

const HEADER_HEIGHT = 52;

export default function FeedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";
  const queryClient = useQueryClient();
  const { mediaFilter, audienceFilter, setMediaFilter, setAudienceFilter } = useApp();

  const topOffset = isWeb ? 67 : insets.top;

  // Map local filter types to API enum values
  const apiMediaType = mediaFilter as GetFeedMediaType;
  const apiAudience = audienceFilter as GetFeedAudience;

  const feedKey = getGetFeedQueryKey({ mediaType: apiMediaType, audience: apiAudience });

  const { data: posts, isLoading, error, refetch } = useGetFeed({
    mediaType: apiMediaType,
    audience: apiAudience,
  });

  const { data: currentUser } = useGetMe();
  const { data: storyGroups } = useGetStories();
  const { data: notifCount } = useGetNotificationUnreadCount({
    query: { refetchInterval: 30000 },
  });

  const toggleLikeMutation = useToggleLike({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: feedKey }),
    },
  });

  const toggleBookmarkMutation = useToggleBookmark({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: feedKey }),
    },
  });

  const handleLike = useCallback(
    (postId: number) => toggleLikeMutation.mutate({ postId }),
    [toggleLikeMutation]
  );

  const handleBookmark = useCallback(
    (postId: number) => toggleBookmarkMutation.mutate({ postId }),
    [toggleBookmarkMutation]
  );

  const renderPost = useCallback(
    ({ item }: { item: PostWithMeta }) => (
      <PostCard post={item} onLike={handleLike} onBookmark={handleBookmark} />
    ),
    [handleLike, handleBookmark]
  );

  const ListHeader = (
    <View>
      <View style={{ height: topOffset + HEADER_HEIGHT }} />
      {currentUser && (
        <StoryRow currentUser={currentUser} storyGroups={storyGroups ?? []} />
      )}
      <FilterBar
        mediaFilter={mediaFilter}
        audienceFilter={audienceFilter}
        onMediaChange={setMediaFilter}
        onAudienceChange={setAudienceFilter}
      />
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Fixed header */}
      <View style={[styles.header, { top: 0, paddingTop: topOffset, backgroundColor: "transparent" }]}>
        {isIOS ? (
          <BlurView intensity={80} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
        )}
        <View style={styles.headerContent}>
          <Text style={[styles.wordmark, { color: colors.primary }]}>pulse</Text>
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => router.push("/compose")}
              hitSlop={8}
            >
              <Ionicons name="add-circle-outline" size={26} color={colors.foreground} />
            </Pressable>
            <Pressable
              onPress={() => router.push("/notifications")}
              hitSlop={8}
              style={styles.bellWrapper}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.foreground} />
              {(notifCount?.count ?? 0) > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.likeActive }]}>
                  <Text style={styles.badgeText}>
                    {(notifCount?.count ?? 0) > 9 ? "9+" : notifCount!.count}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </View>

      {isLoading && !posts ? (
        <View style={[styles.center, { paddingTop: topOffset + HEADER_HEIGHT + 200 }]}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : error ? (
        <View style={[styles.center, { paddingTop: topOffset + HEADER_HEIGHT + 100 }]}>
          <Ionicons name="wifi-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Unable to load feed</Text>
          <Pressable onPress={() => refetch()} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={[styles.retryText, { color: colors.primaryForeground }]}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={posts ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderPost}
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="images-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No posts yet</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Try switching filters to see more content
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
          )}
          contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
          onRefresh={refetch}
          refreshing={isLoading}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 10,
    overflow: "hidden",
  },
  headerContent: {
    height: HEADER_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
  },
  wordmark: {
    fontSize: 26,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  headerRight: { flexDirection: "row", gap: 16, alignItems: "center" },
  bellWrapper: { position: "relative" },
  badge: {
    position: "absolute",
    top: -5,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  separator: { height: StyleSheet.hairlineWidth },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    gap: 12,
    paddingHorizontal: 40,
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
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 4,
  },
  retryText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
});
