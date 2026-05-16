// Worker registration screen
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";

import { kn, SKILL_OPTIONS, Skill } from "@/src/i18n/kn";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { storage } from "@/src/utils/storage";

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [rate, setRate] = useState("");
  const [area, setArea] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    })();
  }, []);

  const toggleSkill = (s: Skill) => {
    setSelectedSkills((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  };

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(kn.location_permission_needed);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      setPhoto(result.assets[0].base64);
    }
  };

  const submit = async () => {
    if (!name || !phone || !rate || !area || selectedSkills.length === 0) {
      Alert.alert(kn.error, kn.required_field);
      return;
    }
    if (!coords) {
      Alert.alert(kn.location_permission_needed, kn.location_permission_msg);
      return;
    }
    setSubmitting(true);
    try {
      const worker = await api.createWorker({
        name,
        phone,
        photo_base64: photo,
        skills: selectedSkills,
        daily_rate: parseInt(rate, 10) || 0,
        area,
        latitude: coords.lat,
        longitude: coords.lon,
      });
      await storage.setItem("worker_id", worker.id);
      router.replace("/worker-dashboard");
    } catch (e: any) {
      Alert.alert(kn.error, String(e?.message ?? e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            testID="back-btn"
          >
            <Ionicons name="arrow-back" size={28} color={theme.colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>{kn.register_worker}</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Photo */}
          <TouchableOpacity
            style={styles.photoBox}
            onPress={pickPhoto}
            testID="add-photo-btn"
            activeOpacity={0.85}
          >
            {photo ? (
              <Image
                source={{ uri: `data:image/jpeg;base64,${photo}` }}
                style={styles.photo}
              />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera" size={48} color={theme.colors.primary} />
                <Text style={styles.photoLabel}>{kn.add_photo}</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Name */}
          <View style={styles.field}>
            <Text style={styles.label}>{kn.full_name}</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder={kn.full_name}
              placeholderTextColor={theme.colors.textMed}
              testID="name-input"
            />
          </View>

          {/* Phone */}
          <View style={styles.field}>
            <Text style={styles.label}>{kn.phone_number}</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="9XXXXXXXXX"
              placeholderTextColor={theme.colors.textMed}
              keyboardType="phone-pad"
              testID="phone-input"
            />
          </View>

          {/* Rate */}
          <View style={styles.field}>
            <Text style={styles.label}>
              {kn.daily_rate} ({kn.rupees})
            </Text>
            <TextInput
              style={styles.input}
              value={rate}
              onChangeText={setRate}
              placeholder="500"
              placeholderTextColor={theme.colors.textMed}
              keyboardType="numeric"
              testID="rate-input"
            />
          </View>

          {/* Area */}
          <View style={styles.field}>
            <Text style={styles.label}>{kn.area_street}</Text>
            <TextInput
              style={styles.input}
              value={area}
              onChangeText={setArea}
              placeholder={kn.area_street}
              placeholderTextColor={theme.colors.textMed}
              testID="area-input"
            />
          </View>

          {/* Skills */}
          <View style={styles.field}>
            <Text style={styles.label}>{kn.select_skills}</Text>
            <View style={styles.skillsRow}>
              {SKILL_OPTIONS.map((opt) => {
                const active = selectedSkills.includes(opt.key);
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.skillChip, active && styles.skillChipActive]}
                    onPress={() => toggleSkill(opt.key)}
                    testID={`skill-${opt.key}`}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name={active ? "checkmark-circle" : "ellipse-outline"}
                      size={24}
                      color={
                        active ? theme.colors.onPrimary : theme.colors.primary
                      }
                    />
                    <Text
                      style={[
                        styles.skillText,
                        active && styles.skillTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={submit}
            disabled={submitting}
            testID="submit-btn"
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={28} color="#fff" />
                <Text style={styles.submitText}>{kn.save_profile}</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.spacing.md,
    backgroundColor: theme.colors.header,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
  },
  backBtn: { padding: 8, marginRight: 8 },
  title: {
    fontSize: theme.font.h2,
    fontWeight: "800",
    color: theme.colors.textHigh,
  },
  scroll: { padding: theme.spacing.md, paddingBottom: 64 },
  photoBox: {
    alignSelf: "center",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    overflow: "hidden",
    marginBottom: theme.spacing.lg,
    backgroundColor: theme.colors.header,
  },
  photo: { width: "100%", height: "100%" },
  photoPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  photoLabel: {
    marginTop: 6,
    fontSize: theme.font.small + 2,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  field: { marginBottom: theme.spacing.md },
  label: {
    fontSize: theme.font.body,
    fontWeight: "700",
    color: theme.colors.textHigh,
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: theme.font.bodyLg,
    color: theme.colors.textHigh,
    backgroundColor: theme.colors.surface,
    minHeight: 56,
  },
  skillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  skillChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
    gap: 8,
    minHeight: 48,
  },
  skillChipActive: { backgroundColor: theme.colors.primary },
  skillText: {
    fontSize: theme.font.body,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  skillTextActive: { color: theme.colors.onPrimary },
  submitBtn: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    height: 64,
    borderRadius: theme.radius.lg,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  submitText: {
    color: "#fff",
    fontSize: theme.font.button,
    fontWeight: "800",
  },
});
