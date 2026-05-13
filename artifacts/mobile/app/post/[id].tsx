import React, { useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPost,
  useGetComments,
  useCreateComment,
  useToggleLike,
  useToggleBookmark,
  getGetPostQueryKey,
  getGetCommentsQueryKey,
  getGetFeedQueryKey,
  type CommentWithUser,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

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

function formatCount(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");
  const inputRef = useRef<TextInput>(null);

  const postId = parseInt(id ?? "0", 10);

  const { data: post, isLoading: postLoading } = useGetPost(postId, {
    query: { enabled: postId > 0 },
  });

  const { data: comments, isLoading: commentsLoading } = useGetComments(postId, {
    query: { enabled: postId > 0 },
  });

  const toggleLikeMutation = useToggleLike({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
      },
    },
  });

  const toggleBookmarkMutation = useToggleBookmark({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
      },
    },
  });

  const createCommentMutation = useCreateComment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCommentsQueryKey(postId) });
        queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
        setCommentText("");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
    },
  });

  const handleSendComment = () => {
    const trimmed = commentText.trim();
    if (!trimmed || createCommentMutation.isPending) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    createCommentMutation.mutate({ postId, data: { content: trimmed } });
  };

  const renderComment = ({ item }: { item: CommentWithUser }) => (
    <View style={[styles.commentRow, { borderBottomColor: colors.border }]}>
      <Pressable onPress={() => router.push({ pathname: "/user/[id]", params: { id: String(item.user.id) } })}>
        <UserAvatar color={item.user.avatarColor} initials={item.user.avatarInitials} size={34} />
      </Pressable>
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={[styles.commentName, { color: colors.foreground }]}>
            {item.user.displayName}
          </Text>
          <Text style={[styles.commentTime, { color: colors.mutedForeground }]}>
            {timeAgo(item.createdAt)}
          </Text>
        </View>
        <Text style={[styles.commentText, { color: colors.foreground }]}>
          {item.content}
        </Text>
      </View>
    </View>
  );

  if (postLoading || !post) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Post</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loader}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  const PostHeader = (
    <View>
      {/* Post body */}
      <View style={[styles.postBody, { borderBottomColor: colors.border }]}>
        <Pressable
          style={styles.postAuthor}
          onPress={() => router.push({ pathname: "/user/[id]", params: { id: String(post.user.id) } })}
        >
          <UserAvatar
            color={post.user.avatarColor}
            initials={post.user.avatarInitials}
            size={42}
          />
          <View>
            <Text style={[styles.authorName, { color: colors.foreground }]}>
              {post.user.displayName}
            </Text>
            <Text style={[styles.authorHandle, { color: colors.mutedForeground }]}>
              @{post.user.username} · {timeAgo(post.createdAt)}
            </Text>
          </View>
        </Pressable>

        <Text style={[styles.postContent, { color: colors.foreground }]}>
          {post.content}
        </Text>

        {post.type === "photo" && (
          <View style={[styles.mediaPlaceholder, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Ionicons name="image-outline" size={40} color={colors.mutedForeground} />
            <Text style={[styles.mediaCopy, { color: colors.mutedForeground }]}>Photo</Text>
          </View>
        )}

        {post.type === "video" && (
          <View style={[styles.videoPlaceholder, { backgroundColor: "#1E293B", borderColor: colors.border }]}>
            <View style={[styles.playBtn, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
              <Ionicons name="play" size={28} color="#FFFFFF" />
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={[styles.actions, { borderTopColor: colors.border }]}>
          <Pressable
            style={styles.actionBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleLikeMutation.mutate({ postId });
            }}
          >
            <Ionicons
              name={post.isLiked ? "heart" : "heart-outline"}
              size={22}
              color={post.isLiked ? colors.likeActive : colors.mutedForeground}
            />
            <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
              {formatCount(post.likesCount)}
            </Text>
          </Pressable>

          <Pressable style={styles.actionBtn} onPress={() => inputRef.current?.focus()}>
            <Ionicons name="chatbubble-outline" size={21} color={colors.mutedForeground} />
            <Text style={[styles.actionCount, { color: colors.mutedForeground }]}>
              {formatCount(post.commentsCount)}
            </Text>
          </Pressable>

          <Pressable style={styles.actionBtn}>
            <Feather name="share-2" size={20} color={colors.mutedForeground} />
          </Pressable>

          <Pressable
            style={[styles.actionBtn, { marginLeft: "auto" }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleBookmarkMutation.mutate({ postId });
            }}
          >
            <Ionicons
              name={post.isBookmarked ? "bookmark" : "bookmark-outline"}
              size={22}
              color={post.isBookmarked ? colors.primary : colors.mutedForeground}
            />
          </Pressable>
        </View>
      </View>

      {/* Comments heading */}
      <View style={[styles.commentsHeading, { borderBottomColor: colors.border }]}>
        <Text style={[styles.commentsTitle, { color: colors.foreground }]}>
          Comments
          {(comments?.length ?? 0) > 0 && (
            <Text style={{ color: colors.mutedForeground }}> ({comments!.length})</Text>
          )}
        </Text>
      </View>

      {commentsLoading && (
        <View style={styles.commentsLoader}>
          <ActivityIndicator color={colors.primary} />
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 10,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Post</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <FlatList
          data={comments ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderComment}
          ListHeaderComponent={PostHeader}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={isWeb ? { paddingBottom: 8 } : undefined}
          ListEmptyComponent={
            commentsLoading ? null : (
              <View style={styles.emptyComments}>
                <Ionicons name="chatbubble-outline" size={36} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  Be the first to comment
                </Text>
              </View>
            )
          }
        />

        {/* Comment input */}
        <View
          style={[
            styles.inputContainer,
            {
              borderTopColor: colors.border,
              backgroundColor: colors.background,
              paddingBottom: bottomPad > 0 ? bottomPad : 12,
            },
          ]}
        >
          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              {
                backgroundColor: colors.muted,
                color: colors.foreground,
                fontFamily: "Poppins_400Regular",
              },
            ]}
            value={commentText}
            onChangeText={setCommentText}
            placeholder="Add a comment..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            maxLength={300}
          />
          <Pressable
            onPress={handleSendComment}
            disabled={!commentText.trim() || createCommentMutation.isPending}
            style={[
              styles.sendBtn,
              {
                backgroundColor: commentText.trim() ? colors.primary : colors.muted,
              },
            ]}
          >
            {createCommentMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.primaryForeground} />
            ) : (
              <Ionicons
                name="send"
                size={18}
                color={commentText.trim() ? colors.primaryForeground : colors.mutedForeground}
              />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  postBody: {
    padding: 16,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  postAuthor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorName: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  authorHandle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    marginTop: 1,
  },
  postContent: {
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
    lineHeight: 24,
  },
  mediaPlaceholder: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  mediaCopy: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
  },
  videoPlaceholder: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  actionCount: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
  },
  commentsHeading: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  commentsTitle: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  commentsLoader: {
    paddingVertical: 24,
    alignItems: "center",
  },
  commentRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  commentContent: { flex: 1, gap: 4 },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  commentName: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  commentTime: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
  commentText: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    lineHeight: 20,
  },
  emptyComments: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    fontSize: 15,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
