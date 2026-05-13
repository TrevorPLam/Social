import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";

interface UserAvatarProps {
  color: string;
  initials: string;
  size?: number;
  showRing?: boolean;
  ringColor?: string;
}

export function UserAvatar({
  color,
  initials,
  size = 40,
  showRing = false,
  ringColor,
}: UserAvatarProps) {
  const colors = useColors();
  const ringSize = size + 6;
  const fontSize = size * 0.36;

  if (showRing) {
    return (
      <View
        style={[
          styles.ringContainer,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderColor: ringColor ?? colors.storyRing,
          },
        ]}
      >
        <View
          style={[
            styles.avatar,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
          ]}
        >
          <Text style={[styles.initials, { fontSize, color: "#FFFFFF" }]}>{initials}</Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}
    >
      <Text style={[styles.initials, { fontSize, color: "#FFFFFF" }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ringContainer: {
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
});
