import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import type { StoryGroup, UserProfile } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";
import { StoryViewer } from "@/components/StoryViewer";
import { StoryComposer } from "@/components/StoryComposer";

interface StoryRowProps {
  currentUser: UserProfile;
  storyGroups: StoryGroup[];
}

export function StoryRow({ currentUser, storyGroups }: StoryRowProps) {
  const colors = useColors();
  const [viewerGroup, setViewerGroup] = useState<number | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const ownGroup = storyGroups.find((g) => g.userId === currentUser.id);
  const othersGroups = storyGroups.filter((g) => g.userId !== currentUser.id);

  const allGroups = ownGroup
    ? [ownGroup, ...othersGroups]
    : storyGroups;

  const openViewer = (groupIndex: number) => setViewerGroup(groupIndex);

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* Your story item */}
        <Pressable
          style={styles.item}
          onPress={() => {
            if (ownGroup && ownGroup.stories.length > 0) {
              openViewer(0);
            } else {
              setComposerOpen(true);
            }
          }}
        >
          <View
            style={[
              styles.ringWrapper,
              ownGroup && ownGroup.stories.length > 0
                ? { borderColor: colors.storyRing, borderWidth: 2.5 }
                : { borderColor: colors.border, borderWidth: 1.5 },
            ]}
          >
            <UserAvatar
              color={currentUser.avatarColor}
              initials={currentUser.avatarInitials}
              size={54}
            />
            {(!ownGroup || ownGroup.stories.length === 0) && (
              <View style={[styles.addBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.addBadgeText}>+</Text>
              </View>
            )}
          </View>
          <Text style={[styles.label, { color: colors.mutedForeground }]} numberOfLines={1}>
            Your Story
          </Text>
        </Pressable>

        {/* Other users' stories */}
        {othersGroups.map((group) => {
          const groupIndexInAll = allGroups.findIndex((g) => g.userId === group.userId);
          const hasUnviewed = group.hasUnviewed;
          return (
            <Pressable
              key={group.userId}
              style={styles.item}
              onPress={() => openViewer(groupIndexInAll)}
            >
              <UserAvatar
                color={group.user.avatarColor}
                initials={group.user.avatarInitials}
                size={54}
                showRing
                ringColor={hasUnviewed ? colors.storyRing : colors.mutedForeground}
              />
              <Text
                style={[styles.label, { color: colors.mutedForeground }]}
                numberOfLines={1}
              >
                {group.user.username.split(".")[0]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {viewerGroup !== null && allGroups.length > 0 && (
        <StoryViewer
          groups={allGroups}
          initialGroupIndex={viewerGroup}
          onClose={() => setViewerGroup(null)}
          currentUserId={currentUser.id}
        />
      )}

      {composerOpen && (
        <StoryComposer onClose={() => setComposerOpen(false)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 14,
  },
  item: {
    alignItems: "center",
    gap: 6,
    width: 66,
  },
  ringWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  addBadge: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  addBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  label: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
});
