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
  Alert,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { fetch as expoFetch } from "expo/fetch";
import { File } from "expo-file-system";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateStory, getGetStoriesQueryKey, requestUploadUrl } from "@workspace/api-client-react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PALETTE = [
  "#0EA5E9", "#8B5CF6", "#EC4899", "#EF4444",
  "#F97316", "#EAB308", "#22C55E", "#14B8A6",
  "#6366F1", "#1D4ED8", "#0F172A", "#7C3AED",
];

type Mode = "text" | "photo" | "video";

interface StoryComposerProps {
  onClose: () => void;
}

export function StoryComposer({ onClose }: StoryComposerProps) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [bg, setBg] = useState(PALETTE[0]);
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const createMutation = useCreateStory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStoriesQueryKey() });
        onClose();
      },
    },
  });

  const isPending = uploading || createMutation.isPending;

  // ── Upload helper ──────────────────────────────────────────────────────────
  async function uploadMedia(uri: string, type: "photo" | "video"): Promise<string> {
    const ext = type === "video" ? "mp4" : "jpg";
    const contentType = type === "video" ? "video/mp4" : "image/jpeg";
    const name = `story-${Date.now()}.${ext}`;

    // Get file size
    let size = 0;
    try {
      const resp = await fetch(uri);
      const blob = await resp.blob();
      size = blob.size;
    } catch {
      size = 1;
    }

    // Step 1: Request presigned URL
    const { uploadURL, objectPath } = await requestUploadUrl({ name, size, contentType });

    // Step 2: Upload directly to GCS
    const file = new File(uri);
    const formBody = new FormData();
    formBody.append("file", file as unknown as Blob);

    await expoFetch(uploadURL, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file as unknown as BodyInit,
    });

    return objectPath;
  }

  // ── Media pickers ──────────────────────────────────────────────────────────
  async function pickFromCamera(mediaTypes: "images" | "videos") {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera access is required to capture media.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes,
      quality: 0.85,
      videoMaxDuration: 15,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
    }
  }

  async function pickFromGallery(mediaTypes: "images" | "videos") {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Photo library access is required to select media.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes,
      quality: 0.85,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
    }
  }

  // ── Share ──────────────────────────────────────────────────────────────────
  async function handleShare() {
    try {
      setUploading(true);
      let mediaUrl: string | undefined;
      let mediaType: string | undefined;

      if (mediaUri && mode !== "text") {
        const type = mode === "video" ? "video" : "photo";
        mediaUrl = await uploadMedia(mediaUri, type);
        mediaType = type;
      }

      createMutation.mutate({
        content: text.trim(),
        backgroundColor: bg,
        mediaUrl,
        mediaType,
      });
    } catch (e) {
      setUploading(false);
      Alert.alert("Upload failed", "Could not upload your media. Please try again.");
    }
  }

  const canPost =
    mode === "text" ? text.trim().length > 0 : mediaUri !== null;

  const topPad = Platform.OS === "ios" ? insets.top + 8 : 36;

  return (
    <Modal animationType="slide" transparent={false} visible statusBarTranslucent>
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: mode === "text" ? bg : "#000" }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad }]}>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>

          {/* Mode tabs */}
          <View style={styles.modeTabs}>
            {(["text", "photo", "video"] as Mode[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => { setMode(m); setMediaUri(null); }}
                style={[styles.modeTab, mode === m && styles.modeTabActive]}
              >
                <Text style={[styles.modeTabText, mode === m && styles.modeTabTextActive]}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={handleShare}
            disabled={!canPost || isPending}
            style={[styles.postBtn, !canPost && { opacity: 0.4 }]}
          >
            {isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.postBtnText}>Share</Text>
            )}
          </Pressable>
        </View>

        {/* ── Text mode ── */}
        {mode === "text" && (
          <>
            <View style={styles.canvas}>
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
            <View style={[styles.paletteWrapper, { paddingBottom: insets.bottom + 16 }]}>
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
                    style={[styles.swatch, { backgroundColor: c }, bg === c && styles.swatchActive]}
                  />
                ))}
              </ScrollView>
            </View>
          </>
        )}

        {/* ── Photo mode ── */}
        {mode === "photo" && (
          <View style={styles.canvas}>
            {mediaUri ? (
              <>
                <Image source={{ uri: mediaUri }} style={styles.previewImage} contentFit="contain" />
                <Pressable
                  style={styles.changeMedia}
                  onPress={() => setMediaUri(null)}
                >
                  <Ionicons name="refresh" size={18} color="#fff" />
                  <Text style={styles.changeMediaText}>Change</Text>
                </Pressable>
              </>
            ) : (
              <View style={styles.pickOptions}>
                <Pressable
                  style={styles.pickBtn}
                  onPress={() => pickFromCamera("images")}
                >
                  <Ionicons name="camera" size={40} color="#fff" />
                  <Text style={styles.pickBtnText}>Camera</Text>
                </Pressable>
                <View style={styles.pickDivider} />
                <Pressable
                  style={styles.pickBtn}
                  onPress={() => pickFromGallery("images")}
                >
                  <Ionicons name="images" size={40} color="#fff" />
                  <Text style={styles.pickBtnText}>Gallery</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* ── Video mode ── */}
        {mode === "video" && (
          <View style={styles.canvas}>
            {mediaUri ? (
              <>
                <View style={styles.videoPreview}>
                  <Ionicons name="videocam" size={60} color="rgba(255,255,255,0.7)" />
                  <Text style={styles.videoReadyText}>Video ready</Text>
                  <Text style={styles.videoReadySubtext}>Tap Share to post your story</Text>
                </View>
                <Pressable
                  style={styles.changeMedia}
                  onPress={() => setMediaUri(null)}
                >
                  <Ionicons name="refresh" size={18} color="#fff" />
                  <Text style={styles.changeMediaText}>Change</Text>
                </Pressable>
              </>
            ) : (
              <View style={styles.pickOptions}>
                <Pressable
                  style={styles.pickBtn}
                  onPress={() => pickFromCamera("videos")}
                >
                  <Ionicons name="videocam" size={40} color="#fff" />
                  <Text style={styles.pickBtnText}>Record</Text>
                  <Text style={styles.pickBtnSubtext}>Up to 15 sec</Text>
                </Pressable>
                <View style={styles.pickDivider} />
                <Pressable
                  style={styles.pickBtn}
                  onPress={() => pickFromGallery("videos")}
                >
                  <Ionicons name="film" size={40} color="#fff" />
                  <Text style={styles.pickBtnText}>Library</Text>
                  <Text style={styles.pickBtnSubtext}>Choose video</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  modeTabs: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    padding: 3,
    gap: 2,
  },
  modeTab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
  },
  modeTabActive: {
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  modeTabText: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  modeTabTextActive: {
    color: "#000",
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
  canvas: {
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
  pickOptions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
    width: "100%",
  },
  pickBtn: {
    flex: 1,
    alignItems: "center",
    gap: 10,
    paddingVertical: 32,
  },
  pickBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  pickBtnSubtext: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    marginTop: -6,
  },
  pickDivider: {
    width: 1,
    height: 80,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  previewImage: {
    width: "100%",
    height: "75%",
    borderRadius: 12,
  },
  videoPreview: {
    alignItems: "center",
    gap: 12,
  },
  videoReadyText: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
  },
  videoReadySubtext: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
  },
  changeMedia: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 16,
  },
  changeMediaText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    fontWeight: "500",
  },
});
