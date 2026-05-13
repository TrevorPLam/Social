import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  StyleSheet,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateStory, getGetStoriesQueryKey } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

const PALETTE = [
  "#0EA5E9",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
  "#F97316",
  "#EAB308",
  "#22C55E",
  "#14B8A6",
  "#6366F1",
  "#1D4ED8",
  "#0F172A",
  "#7C3AED",
];

interface StoryComposerProps {
  onClose: () => void;
}

export function StoryComposer({ onClose }: StoryComposerProps) {
  const colors = useColors();
  const [text, setText] = useState("");
  const [bg, setBg] = useState(PALETTE[0]);
  const queryClient = useQueryClient();

  const createMutation = useCreateStory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStoriesQueryKey() });
        onClose();
      },
    },
  });

  const canPost = text.trim().length > 0;

  return (
    <Modal animationType="slide" transparent={false} visible statusBarTranslucent>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: bg }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          <Text style={styles.title}>New Story</Text>
          <Pressable
            onPress={() =>
              createMutation.mutate({ content: text.trim(), backgroundColor: bg })
            }
            disabled={!canPost || createMutation.isPending}
            style={[styles.postBtn, !canPost && { opacity: 0.4 }]}
          >
            {createMutation.isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.postBtnText}>Share</Text>
            )}
          </Pressable>
        </View>

        {/* Text input area */}
        <View style={styles.storyCanvas}>
          <TextInput
            style={styles.input}
            placeholder="What's on your mind?"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={200}
            autoFocus
            selectionColor="#fff"
          />
          <Text style={styles.charCount}>{text.length}/200</Text>
        </View>

        {/* Colour palette */}
        <View style={styles.paletteWrapper}>
          <Text style={styles.paletteLabel}>Background</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.palette}
          >
            {PALETTE.map((c) => (
              <Pressable
                key={c}
                onPress={() => setBg(c)}
                style={[
                  styles.swatch,
                  { backgroundColor: c },
                  bg === c && styles.swatchActive,
                ]}
              />
            ))}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 56 : 36,
    paddingBottom: 12,
  },
  title: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  postBtn: {
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 64,
    alignItems: "center",
  },
  postBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  storyCanvas: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  input: {
    color: "#fff",
    fontSize: 26,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    textAlign: "center",
    width: "100%",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  charCount: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    marginTop: 8,
  },
  paletteWrapper: {
    paddingBottom: Platform.OS === "ios" ? 48 : 24,
    paddingTop: 12,
  },
  paletteLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  palette: {
    paddingHorizontal: 16,
    gap: 10,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  swatchActive: {
    borderWidth: 3,
    borderColor: "#fff",
    transform: [{ scale: 1.15 }],
  },
});
