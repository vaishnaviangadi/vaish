import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context";
import { api } from "@/src/api";
import { COLORS } from "@/src/theme";
import { t, Lang } from "@/src/i18n";

export default function LoginScreen() {
  const router = useRouter();
  const { lang, setLang, setUser } = useApp();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"worker" | "employer" | null>(null);
  const [loading, setLoading] = useState(false);

  const L = (k: Parameters<typeof t>[0]) => t(k, lang);

  const onSubmit = async () => {
    if (!name.trim() || !phone.trim() || phone.trim().length < 10 || !role) {
      Alert.alert(L("error"), L("fillAll"));
      return;
    }
    setLoading(true);
    try {
      const user = await api.login(phone.trim(), name.trim(), role);
      await setUser(user);
      if (user.role === "worker") {
        const existing = await api.getWorkerByUser(user.id);
        if (existing) router.replace("/worker-dashboard");
        else router.replace("/worker-setup");
      } else {
        router.replace("/employer-home");
      }
    } catch (e: any) {
      Alert.alert(L("error"), e.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} testID="login-screen">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Language toggle */}
          <View style={styles.langRow}>
            <TouchableOpacity
              testID="toggle-kn"
              style={[styles.langTab, lang === "kn" && styles.langTabActive]}
              onPress={() => setLang("kn" as Lang)}
            >
              <Text style={[styles.langTabText, lang === "kn" && styles.langTabTextActive]}>
                ಕನ್ನಡ
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="toggle-en"
              style={[styles.langTab, lang === "en" && styles.langTabActive]}
              onPress={() => setLang("en" as Lang)}
            >
              <Text style={[styles.langTabText, lang === "en" && styles.langTabTextActive]}>
                English
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{L("loginTitle")}</Text>
          <Text style={styles.subtitle}>{L("appName")} · {L("tagline")}</Text>

          <View style={styles.field}>
            <Text style={styles.label}>{L("name")}</Text>
            <TextInput
              testID="input-name"
              value={name}
              onChangeText={setName}
              placeholder={L("enterName")}
              placeholderTextColor="#A8A29E"
              style={styles.input}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{L("phone")}</Text>
            <TextInput
              testID="input-phone"
              value={phone}
              onChangeText={(v) => setPhone(v.replace(/[^0-9+]/g, ""))}
              placeholder={L("enterPhone")}
              placeholderTextColor="#A8A29E"
              style={styles.input}
              keyboardType="phone-pad"
              maxLength={15}
            />
          </View>

          <Text style={[styles.label, { marginTop: 8 }]}>{L("iAm")}</Text>

          <TouchableOpacity
            testID="role-worker"
            style={[styles.roleCard, role === "worker" && styles.roleCardActive]}
            onPress={() => setRole("worker")}
            activeOpacity={0.85}
          >
            <View style={[styles.roleIcon, { backgroundColor: "#FED7AA" }]}>
              <Ionicons name="construct" size={32} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleTitle}>{L("worker")}</Text>
              <Text style={styles.roleDesc}>{L("workerDesc")}</Text>
            </View>
            {role === "worker" && (
              <Ionicons name="checkmark-circle" size={28} color={COLORS.primary} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            testID="role-employer"
            style={[styles.roleCard, role === "employer" && styles.roleCardActive]}
            onPress={() => setRole("employer")}
            activeOpacity={0.85}
          >
            <View style={[styles.roleIcon, { backgroundColor: "#BBF7D0" }]}>
              <Ionicons name="home" size={32} color={COLORS.available} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleTitle}>{L("employer")}</Text>
              <Text style={styles.roleDesc}>{L("employerDesc")}</Text>
            </View>
            {role === "employer" && (
              <Ionicons name="checkmark-circle" size={28} color={COLORS.primary} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            testID="submit-login"
            style={[styles.submit, loading && { opacity: 0.6 }]}
            onPress={onSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>{L("continue")}</Text>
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
  langRow: {
    flexDirection: "row",
    backgroundColor: "#E7E5E4",
    padding: 4,
    borderRadius: 14,
    marginBottom: 24,
  },
  langTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },
  langTabActive: { backgroundColor: COLORS.surface },
  langTabText: { fontSize: 16, fontWeight: "600", color: COLORS.textSecondary },
  langTabTextActive: { color: COLORS.textPrimary, fontWeight: "800" },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  field: { marginBottom: 16 },
  label: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    marginBottom: 8,
    letterSpacing: 0.6,
  },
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
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  roleCardActive: { borderColor: COLORS.primary, backgroundColor: "#FFF7ED" },
  roleIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  roleTitle: { fontSize: 20, fontWeight: "800", color: COLORS.textPrimary },
  roleDesc: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  submit: {
    height: 64,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  submitText: { color: "#fff", fontSize: 20, fontWeight: "800" },
});
