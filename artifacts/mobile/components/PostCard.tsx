import React, { useCallback } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ImageSourcePropType,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";
import { Post } from "@/types";

const POST_IMAGES: Record<string, ImageSourcePropType> = {
  post1: require("@/assets/images/post1.png"),
  post2: require("@/assets/images/post2.png"),
  post3: require("@/assets/images/post3.png"),
};

function formatCount(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

interface PostCardProps {
  post: Post;
  onLike: (id: string) => void;
  onBookmark: (id: string) => void;
  onPress?: () => void;
}

function AnimatedLikeButton({ isLiked, onLike }: { isLiked: boolean; onLike: () => void }) {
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

export function PostCard({ post, onLike, onBookmark, onPress }: PostCardProps) {
  const colors = useColors();

  const handleLike = useCallback(() => onLike(post.id), [post.id, onLike]);
  const handleBookmark = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onBookmark(post.id);
  }, [post.id, onBookmark]);

  return (
    <Pressable onPress={onPress} style={[styles.card, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <UserAvatar color={post.user.avatarColor} initials={post.user.avatarInitials} size={38} />
        <View style={styles.headerText}>
          <Text style={[styles.displayName, { color: colors.foreground }]}>{post.user.displayName}</Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            @{post.user.username} · {post.timestamp}
          </Text>
        </View>
        <Pressable hitSlop={8}>
          <Feather name="more-horizontal" size={20} color={colors.mutedForeground} />
        </Pressable>
      </View>

      {/* Text content */}
      <Text style={[styles.content, { color: colors.foreground }]}>{post.content}</Text>

      {/* Media */}
      {post.type === "photo" && post.imageAsset && (
        <Image
          source={POST_IMAGES[post.imageAsset]}
          style={[styles.mediaImage, { borderColor: colors.border }]}
          resizeMode="cover"
        />
      )}

      {post.type === "video" && (
        <View
          style={[
            styles.videoContainer,
            { backgroundColor: post.videoThumbnailColor ?? "#1E293B", borderColor: colors.border },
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

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <View style={styles.tags}>
          {post.tags.map((tag) => (
            <Text key={tag} style={[styles.tag, { color: colors.primary }]}>
              #{tag}
            </Text>
          ))}
        </View>
      )}

      {/* Actions */}
      <View style={[styles.actions, { borderTopColor: colors.border }]}>
        <View style={styles.actionLeft}>
          <AnimatedLikeButton isLiked={post.isLiked} onLike={handleLike} />
          <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
            {formatCount(post.likes)}
          </Text>

          <Pressable hitSlop={8}>
            <Ionicons name="chatbubble-outline" size={22} color={colors.mutedForeground} />
          </Pressable>
          <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
            {formatCount(post.comments)}
          </Text>

          <Pressable hitSlop={8}>
            <Feather name="share-2" size={21} color={colors.mutedForeground} />
          </Pressable>
          <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
            {formatCount(post.shares)}
          </Text>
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
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  headerText: {
    flex: 1,
  },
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
  mediaImage: {
    width: "100%",
    height: 240,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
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
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  tag: {
    fontSize: 13,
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
