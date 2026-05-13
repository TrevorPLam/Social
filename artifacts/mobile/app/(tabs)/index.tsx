import React, { useCallback } from "react";
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  Platform,
  useColorScheme,
} from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { PostCard } from "@/components/PostCard";
import { StoryRow } from "@/components/StoryRow";
import { FilterBar } from "@/components/FilterBar";
import { Post } from "@/types";

const HEADER_HEIGHT = 52;

export default function FeedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";
  const {
    currentUser,
    allUsers,
    filteredPosts,
    mediaFilter,
    audienceFilter,
    setMediaFilter,
    setAudienceFilter,
    toggleLike,
    toggleBookmark,
  } = useApp();

  const topOffset = isWeb ? 67 : insets.top;

  const renderPost = useCallback(
    ({ item }: { item: Post }) => (
      <PostCard
        post={item}
        onLike={toggleLike}
        onBookmark={toggleBookmark}
      />
    ),
    [toggleLike, toggleBookmark]
  );

  const ListHeader = (
    <View>
      <View style={{ height: topOffset + HEADER_HEIGHT }} />
      <StoryRow currentUser={currentUser} users={allUsers} />
      <FilterBar
        mediaFilter={mediaFilter}
        audienceFilter={audienceFilter}
        onMediaChange={setMediaFilter}
        onAudienceChange={setAudienceFilter}
      />
    </View>
  );

  const ListEmpty = (
    <View style={styles.emptyState}>
      <Ionicons name="images-outline" size={48} color={colors.mutedForeground} />
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No posts yet</Text>
      <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
        Try switching filters to see more content
      </Text>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Fixed header */}
      <View
        style={[
          styles.header,
          { top: 0, paddingTop: topOffset, backgroundColor: "transparent" },
        ]}
      >
        {isIOS ? (
          <BlurView
            intensity={80}
            tint={isDark ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
          />
        )}
        <View style={styles.headerContent}>
          <Text style={[styles.wordmark, { color: colors.primary }]}>pulse</Text>
          <View style={styles.headerRight}>
            <Ionicons name="notifications-outline" size={24} color={colors.foreground} />
          </View>
        </View>
      </View>

      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        showsVerticalScrollIndicator={false}
        scrollEnabled={filteredPosts.length > 0 || true}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        contentContainerStyle={isWeb ? { paddingBottom: 34 } : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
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
  headerRight: {
    flexDirection: "row",
    gap: 16,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 0,
  },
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
});
