import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMe,
  useUpdateMe,
  getGetMeQueryKey,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { UserAvatar } from "@/components/UserAvatar";

const AVATAR_COLORS = [
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#06B6D4",
  "#84CC16",
  "#F97316",
  "#6366F1",
];

function getInitials(displayName: string): string {
  return displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function EditProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 20 : insets.top;
  const bottomPad = isWeb ? 20 : insets.bottom;
  const queryClient = useQueryClient();

  const { data: me } = useGetMe();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);

  useEffect(() => {
    if (me) {
      setDisplayName(me.displayName ?? "");
      setBio(me.bio ?? "");
      setAvatarColor(me.avatarColor ?? AVATAR_COLORS[0]);
    }
  }, [me]);

  const updateMutation = useUpdateMe({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        router.back();
      },
      onError: () => {
        Alert.alert("Error", "Failed to update profile. Please try again.");
      },
    },
  });

  const hasChanges =
    me &&
    (displayName.trim() !== (me.displayName ?? "") ||
      bio.trim() !== (me.bio ?? "") ||
      avatarColor !== me.avatarColor);

  const handleSave = () => {
    if (!displayName.trim()) {
      Alert.alert("Display name required", "Please enter a display name.");
      return;
    }
    updateMutation.mutate({
      data: {
        displayName: displayName.trim(),
        bio: bio.trim(),
        avatarColor,
      },
    });
  };

  const initials = getInitials(displayName || me?.displayName || "?");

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
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.headerBtn}>
          <Ionicons name="close" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Edit Profile</Text>
        <Pressable
          onPress={handleSave}
          disabled={updateMutation.isPending || !hasChanges}
          hitSlop={12}
          style={styles.headerBtn}
        >
          {updateMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text
              style={[
                styles.saveText,
                {
                  color: hasChanges ? colors.primary : colors.mutedForeground,
                  fontFamily: "Poppins_600SemiBold",
                },
              ]}
            >
              Save
            </Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 40 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar preview */}
        <View style={styles.avatarSection}>
          <UserAvatar color={avatarColor} initials={initials} size={90} showRing ringColor={colors.storyRing} />
          <Text style={[styles.avatarHint, { color: colors.mutedForeground }]}>
            Choose a color below
          </Text>
        </View>

        {/* Color picker */}
        <View style={[styles.colorSection, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Avatar color</Text>
          <View style={styles.colorGrid}>
            {AVATAR_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setAvatarColor(c)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: c },
                  avatarColor === c && styles.colorSwatchSelected,
                ]}
              >
                {avatarColor === c && (
                  <Ionicons name="checkmark" size={16} color="#fff" />
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {/* Display name */}
        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Display name</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
            placeholderTextColor={colors.mutedForeground}
            autoCorrect={false}
            maxLength={50}
          />
          <Text style={[styles.charCount, { color: colors.mutedForeground }]}>
            {displayName.length}/50
          </Text>
        </View>

        {/* Bio */}
        <View style={[styles.field, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Bio</Text>
          <TextInput
            style={[styles.input, styles.bioInput, { color: colors.foreground }]}
            value={bio}
            onChangeText={setBio}
            placeholder="Tell people about yourself"
            placeholderTextColor={colors.mutedForeground}
            multiline
            maxLength={160}
            textAlignVertical="top"
          />
          <Text style={[styles.charCount, { color: colors.mutedForeground }]}>
            {bio.length}/160
          </Text>
        </View>
      </ScrollView>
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
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: { width: 60, alignItems: "flex-start" },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  saveText: { fontSize: 16 },
  content: { paddingTop: 24, paddingHorizontal: 20, gap: 0 },
  avatarSection: {
    alignItems: "center",
    gap: 10,
    marginBottom: 28,
  },
  avatarHint: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
  },
  colorSection: {
    paddingBottom: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 8,
    gap: 10,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  colorSwatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  colorSwatchSelected: {
    borderWidth: 3,
    borderColor: "rgba(0,0,0,0.15)",
  },
  field: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontFamily: "Poppins_500Medium",
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
    paddingVertical: 4,
  },
  bioInput: {
    minHeight: 80,
    lineHeight: 22,
  },
  charCount: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    alignSelf: "flex-end",
  },
});
