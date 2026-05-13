import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Dimensions,
  Animated,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import type { StoryGroup, StoryItem } from "@workspace/api-client-react";
import {
  useViewStory,
  useDeleteStory,
  getGetStoriesQueryKey,
} from "@workspace/api-client-react";
import { UserAvatar } from "@/components/UserAvatar";
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const STORY_DURATION = 5000;

interface StoryViewerProps {
  groups: StoryGroup[];
  initialGroupIndex: number;
  onClose: () => void;
  currentUserId: number;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function StoryViewer({ groups, initialGroupIndex, onClose, currentUserId }: StoryViewerProps) {
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const queryClient = useQueryClient();

  const group = groups[groupIdx];
  const story: StoryItem | undefined = group?.stories[storyIdx];

  const viewMutation = useViewStory({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetStoriesQueryKey() }),
    },
  });
  const deleteMutation = useDeleteStory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStoriesQueryKey() });
        onClose();
      },
    },
  });

  const goNext = useCallback(() => {
    if (!group) return;
    if (storyIdx < group.stories.length - 1) {
      setStoryIdx((i) => i + 1);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((i) => i + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  }, [group, storyIdx, groupIdx, groups.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
    } else if (groupIdx > 0) {
      setGroupIdx((i) => i - 1);
      setStoryIdx(0);
    }
  }, [storyIdx, groupIdx]);

  useEffect(() => {
    if (!story) return;
    progress.setValue(0);
    viewMutation.mutate({ storyId: story.id });

    if (paused) return;
    animRef.current?.stop();
    animRef.current = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    });
    animRef.current.start(({ finished }) => {
      if (finished) goNext();
    });
    return () => animRef.current?.stop();
  }, [story?.id, paused]);

  useEffect(() => {
    if (paused) {
      animRef.current?.stop();
    } else {
      animRef.current?.start(({ finished }) => {
        if (finished) goNext();
      });
    }
  }, [paused]);

  if (!group || !story) return null;

  const isOwnStory = story.userId === currentUserId;

  return (
    <Modal animationType="fade" transparent={false} visible statusBarTranslucent>
      <View style={[styles.container, { backgroundColor: story.backgroundColor }]}>
        {/* Progress bars */}
        <View style={styles.progressRow}>
          {group.stories.map((s, i) => (
            <View key={s.id} style={[styles.progressTrack, { flex: 1 }]}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width:
                      i < storyIdx
                        ? "100%"
                        : i === storyIdx
                        ? progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] })
                        : "0%",
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Header */}
        <View style={styles.header}>
          <UserAvatar
            color={group.user.avatarColor}
            initials={group.user.avatarInitials}
            size={36}
          />
          <View style={styles.headerMeta}>
            <Text style={styles.headerName}>{group.user.displayName}</Text>
            <Text style={styles.headerTime}>{timeAgo(story.createdAt)}</Text>
          </View>
          <View style={styles.headerActions}>
            {isOwnStory && (
              <Pressable
                hitSlop={8}
                onPress={() => deleteMutation.mutate({ storyId: story.id })}
              >
                <Ionicons name="trash-outline" size={22} color="#fff" />
              </Pressable>
            )}
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={26} color="#fff" />
            </Pressable>
          </View>
        </View>

        {/* Story content */}
        <View style={styles.storyBody}>
          <Text style={styles.storyText}>{story.content}</Text>
        </View>

        {/* Tap zones */}
        <View style={styles.tapZones} pointerEvents="box-none">
          <Pressable
            style={styles.tapLeft}
            onPress={goPrev}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          />
          <Pressable
            style={styles.tapRight}
            onPress={goNext}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          />
        </View>

        {/* Views count (own stories only) */}
        {isOwnStory && (
          <View style={styles.viewsRow}>
            <Ionicons name="eye-outline" size={16} color="rgba(255,255,255,0.8)" />
            <Text style={styles.viewsText}>{story.viewsCount} views</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progressRow: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 12,
    paddingTop: Platform.OS === "ios" ? 56 : 36,
    paddingBottom: 8,
  },
  progressTrack: {
    height: 3,
    backgroundColor: "rgba(255,255,255,0.35)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#fff",
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  headerMeta: { flex: 1 },
  headerName: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  headerTime: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
  },
  headerActions: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },
  storyBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  storyText: {
    color: "#fff",
    fontSize: 28,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 38,
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tapZones: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
  },
  tapLeft: { flex: 1 },
  tapRight: { flex: 2 },
  viewsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 48 : 28,
  },
  viewsText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
  },
});
