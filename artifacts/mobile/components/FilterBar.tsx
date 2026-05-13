import React from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";
import { MediaType, AudienceFilter } from "@/types";

interface FilterBarProps {
  mediaFilter: MediaType;
  audienceFilter: AudienceFilter;
  onMediaChange: (f: MediaType) => void;
  onAudienceChange: (f: AudienceFilter) => void;
}

const MEDIA_OPTIONS: { label: string; value: MediaType }[] = [
  { label: "All", value: "all" },
  { label: "Photos", value: "photo" },
  { label: "Videos", value: "video" },
  { label: "Text", value: "text" },
];

export function FilterBar({ mediaFilter, audienceFilter, onMediaChange, onAudienceChange }: FilterBarProps) {
  const colors = useColors();

  return (
    <View style={[styles.wrapper, { borderBottomColor: colors.border }]}>
      <View style={[styles.audienceToggle, { backgroundColor: colors.muted }]}>
        <Pressable
          style={[
            styles.toggleBtn,
            audienceFilter === "forYou" && { backgroundColor: colors.card },
          ]}
          onPress={() => onAudienceChange("forYou")}
        >
          <Text
            style={[
              styles.toggleText,
              {
                color:
                  audienceFilter === "forYou" ? colors.foreground : colors.mutedForeground,
                fontFamily:
                  audienceFilter === "forYou" ? "Poppins_600SemiBold" : "Poppins_400Regular",
              },
            ]}
          >
            For You
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.toggleBtn,
            audienceFilter === "friends" && { backgroundColor: colors.card },
          ]}
          onPress={() => onAudienceChange("friends")}
        >
          <Text
            style={[
              styles.toggleText,
              {
                color:
                  audienceFilter === "friends" ? colors.foreground : colors.mutedForeground,
                fontFamily:
                  audienceFilter === "friends" ? "Poppins_600SemiBold" : "Poppins_400Regular",
              },
            ]}
          >
            Friends
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContainer}
      >
        {MEDIA_OPTIONS.map((opt) => {
          const active = mediaFilter === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onMediaChange(opt.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.muted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: active ? colors.primaryForeground : colors.mutedForeground,
                    fontFamily: active ? "Poppins_600SemiBold" : "Poppins_400Regular",
                  },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 10,
  },
  audienceToggle: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 10,
    borderRadius: 10,
    padding: 3,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
  },
  toggleText: {
    fontSize: 13,
  },
  chipsContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
  },
});
