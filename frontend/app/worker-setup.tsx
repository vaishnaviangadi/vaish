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
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context";
import { api } from "@/src/api";
import { COLORS, PRESET_AVATARS, SKILL_ICONS } from "@/src/theme";
import { t, SKILLS, SkillKey } from "@/src/i18n";

export default function WorkerSetup() {
  const router = useRouter();
  const { user, lang } = useApp();
  const L = (k: Parameters<typeof t>[0]) => t(k, lang);

  const [skill, setSkill] = useState<SkillKey>("cleaning");
  const [rate, setRate] = useState("500");
  const [area, setArea] = useState("");
  const [photo, setPhoto] = useState(PRESET_AVATARS[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) router.replace("/login");
    else if (user.role !== "worker") router.replace("/employer-home");
    else {
      (async () => {
        const existing = await api.getWorkerByUser(user.id);
        if (existing) {
          setSkill(existing.skill as SkillKey);
          setRate(String(existing.daily_rate));
          setArea(existing.area);
          setPhoto(existing.photo);
        }
      })();
    }
  }, [user, router]);

  if (!user) return null;

  const save = async () => {
    const rateNum = parseInt(rate, 10);
    if (!area.trim() || isNaN(rateNum) || rateNum <= 0) {
      Alert.alert(L("error"), L("fillAll"));
      return;
    }
    setSaving(true);
    try {
      await api.upsertWorker({
        user_id: user.id,
        name: user.name,
        phone: user.phone,
        skill,
        daily_rate: rateNum,
        area: area.trim(),
        photo,
        available: false,
      });
      router.replace("/worker-dashboard");
    } catch (e: any) {
      Alert.alert(L("error"), e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} testID="worker-setup-screen">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{L("setupProfile")}</Text>
          <Text style={styles.subtitle}>
            {user.name} · {user.phone}
          </Text>

          <Text style={styles.label}>{L("selectPhoto")}</Text>
          <View style={styles.avatarRow}>
            {PRESET_AVATARS.map((url, i) => (
              <TouchableOpacity
                key={url}
                testID={`avatar-${i}`}
                onPress={() => setPhoto(url)}
                style={[styles.avatarWrap, photo === url && styles.avatarActive]}
              >
                <Image source={{ uri: url }} style={styles.avatar} />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>{L("yourSkill")}</Text>
          <View style={styles.skillsGrid}>
            {SKILLS.map((s) => (
              <TouchableOpacity
                key={s}
                testID={`skill-${s}`}
                style={[styles.skillChip, skill === s && styles.skillChipActive]}
                onPress={() => setSkill(s)}
              >
                <Ionicons
                  name={SKILL_ICONS[s]}
                  size={26}
                  color={skill === s ? "#fff" : COLORS.primary}
                />
                <Text style={[styles.skillText, skill === s && styles.skillTextActive]}>
                  {L(s)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>{L("dailyRate")}</Text>
          <TextInput
            testID="input-rate"
            value={rate}
            onChangeText={(v) => setRate(v.replace(/[^0-9]/g, ""))}
            keyboardType="number-pad"
            style={styles.input}
            placeholder="500"
            placeholderTextColor="#A8A29E"
          />

          <Text style={styles.label}>{L("area")}</Text>
          <TextInput
            testID="input-area"
            value={area}
            onChangeText={setArea}
            style={styles.input}
            placeholder={L("enterArea")}
            placeholderTextColor="#A8A29E"
          />

          <TouchableOpacity
            testID="save-profile"
            style={[styles.submit, saving && { opacity: 0.6 }]}
            onPress={save}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>{L("save")}</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "900", color: COLORS.textPrimary },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4, marginBottom: 16 },
  label: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    marginTop: 16,
    marginBottom: 10,
    letterSpacing: 0.6,
  },
  avatarRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  avatarWrap: {
    borderWidth: 3,
    borderColor: "transparent",
    borderRadius: 50,
    padding: 2,
  },
  avatarActive: { borderColor: COLORS.primary },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  skillsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  skillChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    height: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  skillChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  skillText: { fontSize: 16, fontWeight: "700", color: COLORS.textPrimary },
  skillTextActive: { color: "#fff" },
  input: {
    height: 60,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  submit: {
    height: 64,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },
  submitText: { color: "#fff", fontSize: 20, fontWeight: "800" },
});
