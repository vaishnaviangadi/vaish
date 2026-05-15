import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context";
import { api, Worker, WS_URL } from "@/src/api";
import { COLORS, SKILL_ICONS } from "@/src/theme";
import { t, SkillKey } from "@/src/i18n";

export default function WorkerDashboard() {
  const router = useRouter();
  const { user, setUser, lang, setLang } = useApp();
  const L = (k: Parameters<typeof t>[0]) => t(k, lang);

  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const w = await api.getWorkerByUser(user.id);
      if (!w) {
        router.replace("/worker-setup");
        return;
      }
      setWorker(w);
    } finally {
      setLoading(false);
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "worker") {
      router.replace("/employer-home");
      return;
    }
    load();
  }, [user, router, load]);

  // Listen to WS for thumbs-up updates
  useEffect(() => {
    if (!worker) return;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "rating_update" && msg.worker_id === worker.id) {
            setWorker((prev) => (prev ? { ...prev, thumbs_up: msg.thumbs_up } : prev));
          }
        } catch {}
      };
    } catch {}
    return () => {
      try {
        ws?.close();
      } catch {}
    };
  }, [worker?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async () => {
    if (!worker || toggling) return;
    setToggling(true);
    try {
      const updated = await api.setAvailability(worker.id, !worker.available);
      setWorker(updated);
    } catch (e: any) {
      Alert.alert(L("error"), e.message);
    } finally {
      setToggling(false);
    }
  };

  const logout = async () => {
    await setUser(null);
    router.replace("/language");
  };

  if (loading || !worker) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} testID="worker-dashboard">
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greet}>{L("appName")}</Text>
            <Text style={styles.greetSub}>{worker.name}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              testID="lang-switch"
              style={styles.langBtn}
              onPress={() => setLang(lang === "kn" ? "en" : "kn")}
            >
              <Ionicons name="language" size={20} color={COLORS.textPrimary} />
              <Text style={styles.langBtnText}>{lang === "kn" ? "EN" : "ಕನ್"}</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="logout-btn" style={styles.iconBtn} onPress={logout}>
              <Ionicons name="log-out-outline" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <Image source={{ uri: worker.photo }} style={styles.avatar} />
          <Text style={styles.workerName}>{worker.name}</Text>
          <View style={styles.skillRow}>
            <Ionicons
              name={SKILL_ICONS[worker.skill]}
              size={20}
              color={COLORS.primary}
            />
            <Text style={styles.skillLabel}>{L(worker.skill as SkillKey)}</Text>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>₹{worker.daily_rate}</Text>
              <Text style={styles.statLabel}>{L("perDay")}</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="location" size={18} color={COLORS.textSecondary} />
              <Text style={styles.statValue}>{worker.area}</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="thumbs-up" size={18} color={COLORS.thumbsUp} />
              <Text style={styles.statValue}>{worker.thumbs_up}</Text>
              <Text style={styles.statLabel}>{L("myRatings")}</Text>
            </View>
          </View>
        </View>

        {/* Availability toggle */}
        <Text style={styles.sectionLabel}>{L("tapToToggle")}</Text>
        <TouchableOpacity
          testID="availability-toggle"
          style={[
            styles.toggle,
            worker.available ? styles.toggleOn : styles.toggleOff,
          ]}
          onPress={toggle}
          disabled={toggling}
          activeOpacity={0.85}
        >
          {toggling ? (
            <ActivityIndicator color="#fff" size="large" />
          ) : (
            <>
              <Ionicons
                name={worker.available ? "checkmark-circle" : "close-circle"}
                size={40}
                color="#fff"
              />
              <Text style={styles.toggleText}>
                {worker.available ? L("iAmAvailableToday") : L("notAvailable")}
              </Text>
              <Text style={styles.toggleSubText}>
                {worker.available ? L("online") : L("offline")}
              </Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          testID="edit-profile"
          style={styles.editBtn}
          onPress={() => router.push("/worker-setup")}
        >
          <Ionicons name="create-outline" size={22} color={COLORS.primary} />
          <Text style={styles.editText}>{L("editProfile")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: "center", justifyContent: "center" },
  scroll: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greet: { fontSize: 24, fontWeight: "900", color: COLORS.primary },
  greetSub: { fontSize: 14, color: COLORS.textSecondary },
  headerRight: { flexDirection: "row", gap: 8 },
  langBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
  },
  langBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 12 },
  workerName: { fontSize: 22, fontWeight: "800", color: COLORS.textPrimary },
  skillRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  skillLabel: { fontSize: 16, fontWeight: "600", color: COLORS.primary },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 16,
    gap: 8,
  },
  statBox: { alignItems: "center", flex: 1 },
  statValue: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, marginTop: 2 },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, textTransform: "uppercase" },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  toggle: {
    minHeight: 160,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    borderWidth: 3,
  },
  toggleOn: { backgroundColor: COLORS.available, borderColor: COLORS.availableDark },
  toggleOff: { backgroundColor: COLORS.unavailable, borderColor: COLORS.unavailableDark },
  toggleText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 8,
    textAlign: "center",
  },
  toggleSubText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: 4,
    opacity: 0.85,
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
    marginTop: 20,
  },
  editText: { fontSize: 16, fontWeight: "800", color: COLORS.primary },
});
