import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreatePost,
  useGetMe,
  getGetFeedQueryKey,
  getGetUserPostsQueryKey,
  type PostInputType,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

const POST_TYPES: { type: PostInputType; icon: string; label: string }[] = [
  { type: "text", icon: "text-outline", label: "Text" },
  { type: "photo", icon: "image-outline", label: "Photo" },
  { type: "video", icon: "videocam-outline", label: "Video" },
];

export default function ComposeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const queryClient = useQueryClient();

  const [postType, setPostType] = useState<PostInputType>("text");
  const [content, setContent] = useState("");

  const { data: currentUser } = useGetMe();

  const createPostMutation = useCreatePost({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
        if (currentUser) {
          queryClient.invalidateQueries({
            queryKey: getGetUserPostsQueryKey(currentUser.id),
          });
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      },
      onError: () => {
        Alert.alert("Error", "Failed to post. Please try again.");
      },
    },
  });

  const canPost = content.trim().length > 0 && !createPostMutation.isPending;

  const handlePost = () => {
    if (!canPost) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createPostMutation.mutate({
      data: { type: postType, content: content.trim() },
    });
  };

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
          <Text style={[styles.cancelBtn, { color: colors.mutedForeground }]}>Cancel</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>New Post</Text>
        <Pressable
          onPress={handlePost}
          disabled={!canPost}
          style={[
            styles.postBtn,
            { backgroundColor: canPost ? colors.primary : colors.muted },
          ]}
        >
          {createPostMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <Text
              style={[
                styles.postBtnText,
                { color: canPost ? colors.primaryForeground : colors.mutedForeground },
              ]}
            >
              Post
            </Text>
          )}
        </Pressable>
      </View>

      {/* Type selector */}
      <View style={[styles.typeRow, { borderBottomColor: colors.border }]}>
        {POST_TYPES.map(({ type, icon, label }) => (
          <Pressable
            key={type}
            onPress={() => setPostType(type)}
            style={[
              styles.typeBtn,
              {
                backgroundColor: postType === type ? colors.primary + "22" : colors.muted,
                borderColor: postType === type ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name={icon as any}
              size={18}
              color={postType === type ? colors.primary : colors.mutedForeground}
            />
            <Text
              style={[
                styles.typeBtnText,
                { color: postType === type ? colors.primary : colors.mutedForeground },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Compose area */}
      <View style={styles.composeArea}>
        {currentUser && (
          <UserAvatar
            color={currentUser.avatarColor}
            initials={currentUser.avatarInitials}
            size={42}
          />
        )}
        <View style={styles.inputWrapper}>
          <TextInput
            style={[
              styles.input,
              { color: colors.foreground, fontFamily: "Poppins_400Regular" },
            ]}
            placeholder={
              postType === "text"
                ? "What's on your mind?"
                : postType === "photo"
                ? "Add a caption for your photo..."
                : "Describe your video..."
            }
            placeholderTextColor={colors.mutedForeground}
            value={content}
            onChangeText={setContent}
            multiline
            autoFocus
            maxLength={500}
          />
          {postType !== "text" && (
            <View
              style={[
                styles.mediaHint,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name={postType === "photo" ? "image-outline" : "videocam-outline"}
                size={22}
                color={colors.mutedForeground}
              />
              <Text style={[styles.mediaHintText, { color: colors.mutedForeground }]}>
                {postType === "photo" ? "Photo upload" : "Video upload"} coming soon
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Character count */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Text
          style={[
            styles.charCount,
            {
              color:
                content.length > 450 ? colors.likeActive : colors.mutedForeground,
            },
          ]}
        >
          {content.length}/500
        </Text>
      </View>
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
  cancelBtn: {
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  postBtn: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 20,
    minWidth: 60,
    alignItems: "center",
  },
  postBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  typeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  typeBtnText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
  },
  composeArea: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
    padding: 16,
    alignItems: "flex-start",
  },
  inputWrapper: {
    flex: 1,
    gap: 12,
  },
  input: {
    fontSize: 16,
    lineHeight: 24,
    minHeight: 100,
  },
  mediaHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mediaHintText: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: "flex-end",
  },
  charCount: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
});
