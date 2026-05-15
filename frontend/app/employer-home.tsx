import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  FlatList,
  Linking,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "@/src/context";
import { api, Worker, WS_URL } from "@/src/api";
import { COLORS, SKILL_ICONS } from "@/src/theme";
import { t, SKILLS, SkillKey } from "@/src/i18n";

type SkillFilter = "all" | SkillKey;

export default function EmployerHome() {
  const router = useRouter();
  const { user, setUser, lang, setLang } = useApp();
  const L = (k: Parameters<typeof t>[0]) => t(k, lang);

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [skill, setSkill] = useState<SkillFilter>("all");
  const [area, setArea] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.listWorkers({
        skill,
        area: area.trim() || undefined,
        available_only: availableOnly,
      });
      setWorkers(list);
    } catch (e: any) {
      Alert.alert(L("error"), e.message);
    } finally {
      setLoading(false);
    }
  }, [skill, area, availableOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "employer") {
      router.replace("/worker-dashboard");
      return;
    }
    load();
  }, [user, router, load]);

  // Real-time updates via WebSocket
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "availability_update") {
            setWorkers((prev) =>
              prev.map((w) =>
                w.id === msg.worker_id ? { ...w, available: msg.available } : w
              )
            );
          } else if (msg.type === "rating_update") {
            setWorkers((prev) =>
              prev.map((w) =>
                w.id === msg.worker_id ? { ...w, thumbs_up: msg.thumbs_up } : w
              )
            );
          }
        } catch {}
      };
    } catch {}
    return () => {
      try {
        ws?.close();
      } catch {}
    };
  }, []);

  const call = async (phone: string) => {
    const url = `tel:${phone}`;
    try {
      const ok = await Linking.canOpenURL(url);
      if (ok) await Linking.openURL(url);
      else if (Platform.OS === "web") Alert.alert("Call", phone);
      else Alert.alert(L("error"), L("callFailed"));
    } catch {
      Alert.alert(L("error"), L("callFailed"));
    }
  };

  const thumbsUp = async (w: Worker) => {
    if (!user) return;
    try {
      const updated = await api.thumbsUp(w.id, user.id);
      setWorkers((prev) => prev.map((x) => (x.id === w.id ? updated : x)));
    } catch (e: any) {
      if ((e.message || "").includes("already")) {
        Alert.alert(L("error"), L("alreadyRated"));
      } else {
        Alert.alert(L("error"), e.message);
      }
    }
  };

  const logout = async () => {
    await setUser(null);
    router.replace("/language");
  };

  const renderCard = ({ item: w }: { item: Worker }) => (
    <View style={styles.card} testID={`worker-card-${w.id}`}>
      <View style={styles.cardTop}>
        <Image source={{ uri: w.photo }} style={styles.cardAvatar} />
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={styles.cardName}>{w.name}</Text>
            <View
              style={[
                styles.statusBadge,
                w.available ? styles.statusOn : styles.statusOff,
              ]}
              testID={`status-${w.id}`}
            >
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>
                {w.available ? L("online") : L("offline")}
              </Text>
            </View>
          </View>
          <View style={styles.cardMetaRow}>
            <Ionicons
              name={SKILL_ICONS[w.skill]}
              size={16}
              color={COLORS.primary}
            />
            <Text style={styles.cardSkill}>{L(w.skill as SkillKey)}</Text>
          </View>
          <View style={styles.cardMetaRow}>
            <Ionicons name="location" size={14} color={COLORS.textSecondary} />
            <Text style={styles.cardArea}>{w.area}</Text>
          </View>
          <Text style={styles.cardRate}>
            ₹{w.daily_rate} <Text style={styles.cardRateSm}>{L("perDay")}</Text>
          </Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          testID={`thumbs-${w.id}`}
          style={styles.thumbBtn}
          onPress={() => thumbsUp(w)}
          activeOpacity={0.85}
        >
          <Ionicons name="thumbs-up" size={22} color="#fff" />
          <Text style={styles.thumbCount}>{w.thumbs_up}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID={`call-${w.id}`}
          style={styles.callBtn}
          onPress={() => call(w.phone)}
          activeOpacity={0.85}
        >
          <Ionicons name="call" size={24} color="#fff" />
          <Text style={styles.callText}>{L("call")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} testID="employer-home">
      <View style={styles.header}>
        <View>
          <Text style={styles.appTitle}>{L("appName")}</Text>
          <Text style={styles.appSub}>{L("findWorkers")}</Text>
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

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={20} color={COLORS.textSecondary} />
        <TextInput
          testID="search-area"
          value={area}
          onChangeText={setArea}
          placeholder={L("searchArea")}
          placeholderTextColor="#A8A29E"
          style={styles.searchInput}
          returnKeyType="search"
        />
      </View>

      {/* Skill filter chips */}
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={["all", ...SKILLS] as SkillFilter[]}
        keyExtractor={(s) => s}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item: s }) => (
          <TouchableOpacity
            testID={`filter-${s}`}
            style={[styles.chip, skill === s && styles.chipActive]}
            onPress={() => setSkill(s)}
          >
            {s !== "all" && (
              <Ionicons
                name={SKILL_ICONS[s]}
                size={16}
                color={skill === s ? "#fff" : COLORS.textPrimary}
              />
            )}
            <Text style={[styles.chipText, skill === s && styles.chipTextActive]}>
              {s === "all" ? L("all") : L(s)}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Available toggle */}
      <TouchableOpacity
        testID="available-only-toggle"
        style={[styles.availFilter, availableOnly && styles.availFilterOn]}
        onPress={() => setAvailableOnly((v) => !v)}
        activeOpacity={0.85}
      >
        <Ionicons
          name={availableOnly ? "checkbox" : "square-outline"}
          size={22}
          color={availableOnly ? COLORS.available : COLORS.textSecondary}
        />
        <Text style={[styles.availText, availableOnly && { color: COLORS.available }]}>
          {L("availableOnly")}
        </Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={workers}
          keyExtractor={(w) => w.id}
          renderItem={renderCard}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={64} color={COLORS.unavailable} />
              <Text style={styles.emptyText}>{L("noWorkers")}</Text>
            </View>
          }
          refreshing={loading}
          onRefresh={load}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  appTitle: { fontSize: 26, fontWeight: "900", color: COLORS.primary },
  appSub: { fontSize: 14, color: COLORS.textSecondary, fontWeight: "600" },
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
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    height: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
  },
  searchInput: { flex: 1, fontSize: 16, color: COLORS.textPrimary, height: "100%" },
  chipRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary },
  chipTextActive: { color: "#fff" },
  availFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  availFilterOn: { borderColor: COLORS.available, backgroundColor: "#F0FDF4" },
  availText: { fontSize: 15, fontWeight: "700", color: COLORS.textPrimary },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
  },
  cardTop: { flexDirection: "row", gap: 12 },
  cardAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.border,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  cardName: { fontSize: 18, fontWeight: "800", color: COLORS.textPrimary, flex: 1 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusOn: { backgroundColor: COLORS.available },
  statusOff: { backgroundColor: COLORS.unavailable },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff" },
  statusText: { color: "#fff", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  cardMetaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  cardSkill: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
  cardArea: { fontSize: 13, color: COLORS.textSecondary },
  cardRate: { fontSize: 18, fontWeight: "900", color: COLORS.textPrimary, marginTop: 4 },
  cardRateSm: { fontSize: 12, fontWeight: "600", color: COLORS.textSecondary },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  thumbBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.thumbsUp,
  },
  thumbCount: { color: "#fff", fontSize: 16, fontWeight: "900" },
  callBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.call,
  },
  callText: { color: "#fff", fontSize: 18, fontWeight: "900" },
  empty: { alignItems: "center", padding: 40, gap: 12 },
  emptyText: { fontSize: 16, color: COLORS.textSecondary, fontWeight: "600" },
});
