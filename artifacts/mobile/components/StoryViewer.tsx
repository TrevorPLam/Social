import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Animated,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { VideoView, useVideoPlayer } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import type { StoryGroup, StoryItem } from "@workspace/api-client-react";
import {
  useViewStory,
  useDeleteStory,
  getGetStoriesQueryKey,
} from "@workspace/api-client-react";
import { UserAvatar } from "@/components/UserAvatar";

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

function getMediaServingUrl(objectPath: string): string {
  const base = process.env.EXPO_PUBLIC_DOMAIN
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
    : "";
  return `${base}/api/storage${objectPath}`;
}

// Separate inner component so useVideoPlayer hook is always called
function StoryViewerInner({
  groups,
  initialGroupIndex,
  onClose,
  currentUserId,
}: StoryViewerProps) {
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const queryClient = useQueryClient();

  const group = groups[groupIdx];
  const story: StoryItem | undefined = group?.stories[storyIdx];

  const isVideo = story?.mediaType === "video";
  const mediaUrl = story?.mediaUrl ? getMediaServingUrl(story.mediaUrl) : null;

  // expo-video player — always created, uri updated reactively
  const videoPlayer = useVideoPlayer(isVideo && mediaUrl ? mediaUrl : null, (player) => {
    player.loop = false;
    player.play();
  });

  const viewMutation = useViewStory({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getGetStoriesQueryKey() }),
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

  // Reset + start timer on story change
  useEffect(() => {
    if (!story) return;
    progress.setValue(0);
    viewMutation.mutate({ storyId: story.id });

    if (story.mediaType === "video") return; // video drives its own progress

    animRef.current?.stop();
    if (paused) return;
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

  // Pause / resume for non-video stories
  useEffect(() => {
    if (story?.mediaType === "video") return;
    if (paused) {
      animRef.current?.stop();
    } else {
      animRef.current?.start(({ finished }) => {
        if (finished) goNext();
      });
    }
  }, [paused]);

  // Video pause/play sync
  useEffect(() => {
    if (!isVideo) return;
    if (paused) {
      videoPlayer.pause();
    } else {
      videoPlayer.play();
    }
  }, [paused, isVideo]);

  // Video ended → advance
  useEffect(() => {
    if (!isVideo) return;
    const sub = videoPlayer.addListener("playingChange", (evt) => {
      // When video stops playing and we're near the end, go next
      if (!evt.isPlaying && videoPlayer.duration > 0) {
        const pct = videoPlayer.currentTime / videoPlayer.duration;
        if (pct > 0.95) goNext();
      }
    });
    return () => sub.remove();
  }, [isVideo, videoPlayer, goNext]);

  // Video time → progress bar
  useEffect(() => {
    if (!isVideo) return;
    const sub = videoPlayer.addListener("timeUpdate", (evt) => {
      if (videoPlayer.duration > 0) {
        progress.setValue(evt.currentTime / videoPlayer.duration);
      }
    });
    return () => sub.remove();
  }, [isVideo, videoPlayer]);

  if (!group || !story) return null;

  const isOwnStory = story.userId === currentUserId;
  const hasMedia = !!story.mediaUrl;
  const isPhoto = story.mediaType === "photo";

  return (
    <Modal animationType="fade" transparent={false} visible statusBarTranslucent>
      <View
        style={[
          styles.container,
          { backgroundColor: hasMedia ? "#000" : story.backgroundColor },
        ]}
      >
        {/* Background photo */}
        {isPhoto && mediaUrl && (
          <Image
            source={{ uri: mediaUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        )}

        {/* Background video */}
        {isVideo && mediaUrl && Platform.OS !== "web" && (
          <VideoView
            player={videoPlayer}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            nativeControls={false}
          />
        )}

        {/* Dim overlay for photo/video so UI elements are readable */}
        {hasMedia && <View style={styles.dimOverlay} />}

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
                          ? progress.interpolate({
                              inputRange: [0, 1],
                              outputRange: ["0%", "100%"],
                            })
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

        {/* Text content — centered for text stories, caption for media */}
        {story.content.length > 0 && (
          <View style={[styles.storyBody, hasMedia && styles.storyBodyCaption]}>
            <Text
              style={[styles.storyText, hasMedia && styles.storyTextCaption]}
            >
              {story.content}
            </Text>
          </View>
        )}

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

        {/* Views count — own stories only */}
        {isOwnStory && (
          <View style={styles.viewsRow}>
            <Ionicons
              name="eye-outline"
              size={16}
              color="rgba(255,255,255,0.8)"
            />
            <Text style={styles.viewsText}>{story.viewsCount} views</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

export function StoryViewer(props: StoryViewerProps) {
  return <StoryViewerInner {...props} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dimOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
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
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerTime: {
    color: "rgba(255,255,255,0.75)",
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
  storyBodyCaption: {
    justifyContent: "flex-end",
    paddingBottom: 80,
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
  storyTextCaption: {
    fontSize: 18,
    lineHeight: 26,
    backgroundColor: "rgba(0,0,0,0.35)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    overflow: "hidden",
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
