import React from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import type { UserProfile } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

interface StoryRowProps {
  currentUser: UserProfile;
  users: UserProfile[];
}

export function StoryRow({ currentUser, users }: StoryRowProps) {
  const colors = useColors();
  const storyUsers = users.filter((u) => u.isFollowing).slice(0, 7);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <Pressable style={styles.item}>
        <View style={[styles.addStoryRing, { borderColor: colors.border }]}>
          <UserAvatar
            color={currentUser.avatarColor}
            initials={currentUser.avatarInitials}
            size={54}
          />
          <View style={[styles.addBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.addBadgeText}>+</Text>
          </View>
        </View>
        <Text style={[styles.label, { color: colors.mutedForeground }]} numberOfLines={1}>
          Your Story
        </Text>
      </Pressable>

      {storyUsers.map((user) => (
        <Pressable key={user.id} style={styles.item}>
          <UserAvatar
            color={user.avatarColor}
            initials={user.avatarInitials}
            size={54}
            showRing
            ringColor={colors.storyRing}
          />
          <Text style={[styles.label, { color: colors.mutedForeground }]} numberOfLines={1}>
            {user.username.split(".")[0]}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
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
  addStoryRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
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
