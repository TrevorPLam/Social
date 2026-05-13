import React, { useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import type { PostWithMeta } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

function formatCount(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function HashtagText({ content, color, primaryColor }: { content: string; color: string; primaryColor: string }) {
  const parts = content.split(/(#[a-zA-Z0-9_]+)/g);
  return (
    <Text style={[styles.content, { color }]}>
      {parts.map((part, i) => {
        if (/^#[a-zA-Z0-9_]+$/.test(part)) {
          return (
            <Text
              key={i}
              style={{ color: primaryColor, fontFamily: "Poppins_600SemiBold" }}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/explore",
                  params: { hashtag: part },
                })
              }
            >
              {part}
            </Text>
          );
        }
        return part;
      })}
    </Text>
  );
}

function AnimatedLikeButton({
  isLiked,
  onLike,
}: {
  isLiked: boolean;
  onLike: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const colors = useColors();

  const handlePress = () => {
    scale.value = withSpring(1.35, { damping: 8 }, () => {
      scale.value = withSpring(1);
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLike();
  };

  return (
    <Pressable onPress={handlePress} hitSlop={8}>
      <Animated.View style={animStyle}>
        <Ionicons
          name={isLiked ? "heart" : "heart-outline"}
          size={24}
          color={isLiked ? colors.likeActive : colors.mutedForeground}
        />
      </Animated.View>
    </Pressable>
  );
}

interface PostCardProps {
  post: PostWithMeta;
  onLike: (postId: number) => void;
  onBookmark: (postId: number) => void;
  onPress?: () => void;
}

export function PostCard({ post, onLike, onBookmark, onPress }: PostCardProps) {
  const colors = useColors();

  const handleLike = useCallback(() => onLike(post.id), [post.id, onLike]);
  const handleBookmark = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onBookmark(post.id);
  }, [post.id, onBookmark]);

  const goToPost = useCallback(() => {
    router.push({ pathname: "/post/[id]", params: { id: String(post.id) } });
  }, [post.id]);

  const goToUser = useCallback(() => {
    router.push({ pathname: "/user/[id]", params: { id: String(post.user.id) } });
  }, [post.user.id]);

  return (
    <Pressable onPress={onPress ?? goToPost} style={[styles.card, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={goToUser}>
          <UserAvatar
            color={post.user.avatarColor}
            initials={post.user.avatarInitials}
            size={38}
          />
        </Pressable>
        <Pressable style={styles.headerText} onPress={goToUser}>
          <Text style={[styles.displayName, { color: colors.foreground }]}>
            {post.user.displayName}
          </Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            @{post.user.username} · {timeAgo(post.createdAt)}
          </Text>
        </Pressable>
        <Pressable hitSlop={8}>
          <Feather name="more-horizontal" size={20} color={colors.mutedForeground} />
        </Pressable>
      </View>

      {/* Content with tappable hashtags */}
      <HashtagText content={post.content} color={colors.foreground} primaryColor={colors.primary} />

      {/* Photo placeholder */}
      {post.type === "photo" && (
        <View
          style={[
            styles.mediaPlaceholder,
            { backgroundColor: colors.muted, borderColor: colors.border },
          ]}
        >
          <Ionicons name="image-outline" size={36} color={colors.mutedForeground} />
          <Text style={[styles.mediaCopy, { color: colors.mutedForeground }]}>Photo</Text>
        </View>
      )}

      {/* Video placeholder */}
      {post.type === "video" && (
        <View
          style={[
            styles.videoContainer,
            { backgroundColor: "#1E293B", borderColor: colors.border },
          ]}
        >
          <View style={[styles.playButton, { backgroundColor: colors.videoOverlay }]}>
            <Ionicons name="play" size={28} color="#FFFFFF" />
          </View>
          <View style={[styles.videoBadge, { backgroundColor: colors.videoOverlay }]}>
            <Feather name="video" size={11} color="#FFFFFF" />
            <Text style={styles.videoBadgeText}>Video</Text>
          </View>
        </View>
      )}

      {/* Actions */}
      <View style={[styles.actions, { borderTopColor: colors.border }]}>
        <View style={styles.actionLeft}>
          <AnimatedLikeButton isLiked={post.isLiked} onLike={handleLike} />
          <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
            {formatCount(post.likesCount)}
          </Text>

          <Pressable hitSlop={8} onPress={goToPost}>
            <Ionicons name="chatbubble-outline" size={22} color={colors.mutedForeground} />
          </Pressable>
          <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
            {formatCount(post.commentsCount)}
          </Text>

          <Pressable hitSlop={8}>
            <Feather name="share-2" size={21} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <Pressable onPress={handleBookmark} hitSlop={8}>
          <Ionicons
            name={post.isBookmarked ? "bookmark" : "bookmark-outline"}
            size={22}
            color={post.isBookmarked ? colors.primary : colors.mutedForeground}
          />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  headerText: { flex: 1 },
  displayName: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  meta: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    marginTop: 1,
  },
  content: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    lineHeight: 21,
    marginBottom: 10,
  },
  mediaPlaceholder: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  mediaCopy: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
  },
  videoContainer: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  videoBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  videoBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 2,
  },
  actionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionCount: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    minWidth: 24,
  },
});
