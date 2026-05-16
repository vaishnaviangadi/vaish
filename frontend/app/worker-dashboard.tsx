// Worker dashboard with availability toggle
import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Switch,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { kn, SKILL_OPTIONS } from "@/src/i18n/kn";
import { theme } from "@/src/theme";
import { api, Worker } from "@/src/api";
import { storage } from "@/src/utils/storage";

export default function WorkerDashboard() {
  const router = useRouter();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // INTENTIONAL BUG #1: Local optimistic state used for toggle, but never
  // re-synced with the server response, so flipping the switch updates
  // the toggle UI immediately while the badge ("ಇಂದು ಲಭ್ಯವಿದೆ") shown to the
  // employer can be stale.
  const [availableLocal, setAvailableLocal] = useState(false);

  const load = useCallback(async () => {
    const id = await storage.getItem<string>("worker_id", "");
    if (!id) {
      router.replace("/register");
      return;
    }
    try {
      const w = await api.getWorker(id);
      setWorker(w);
      setAvailableLocal(w.is_available);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const onToggle = async (val: boolean) => {
    if (!worker) return;
    setAvailableLocal(val);
    try {
      await api.toggleAvailability(worker.id, val);
      // BUG: We DO NOT refresh `worker` here, so `worker.is_available` and
      // `last_updated` shown below stay stale.
    } catch {
      setAvailableLocal(!val);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>{kn.loading}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!worker) return null;

  const skillLabels = worker.skills
    .map((s) => SKILL_OPTIONS.find((o) => o.key === s)?.label ?? s)
    .join(", ");

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace("/")} testID="back-btn">
          <Ionicons name="arrow-back" size={28} color={theme.colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{kn.worker_dashboard}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        {/* Profile card */}
        <View style={styles.profileCard} testID="profile-card">
          <View style={styles.avatarWrap}>
            {worker.photo_base64 ? (
              <Image
                source={{ uri: `data:image/jpeg;base64,${worker.photo_base64}` }}
                style={styles.avatar}
              />
            ) : (
              <Ionicons name="person" size={64} color={theme.colors.primary} />
            )}
          </View>
          <Text style={styles.name} testID="worker-name">
            {worker.name}
          </Text>
          <Text style={styles.area}>
            <Ionicons name="location" size={16} color={theme.colors.earth} />{" "}
            {worker.area}
          </Text>
          <Text style={styles.skills}>{skillLabels}</Text>
          <Text style={styles.rate}>
            {kn.rupees} {worker.daily_rate} / {kn.daily_rate}
          </Text>
        </View>

        {/* Availability card */}
        <View
          style={[
            styles.availCard,
            { borderColor: availableLocal ? theme.colors.available : theme.colors.unavailable },
          ]}
          testID="availability-card"
        >
          <View style={styles.availRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: availableLocal
                    ? theme.colors.available
                    : theme.colors.unavailable,
                },
              ]}
            />
            <Text
              style={[
                styles.availText,
                {
                  color: availableLocal
                    ? theme.colors.available
                    : theme.colors.unavailable,
                },
              ]}
              testID="availability-status-text"
            >
              {availableLocal ? kn.available_today : kn.not_available}
            </Text>
          </View>
          <Switch
            value={availableLocal}
            onValueChange={onToggle}
            trackColor={{
              false: theme.colors.unavailable,
              true: theme.colors.available,
            }}
            thumbColor="#fff"
            ios_backgroundColor={theme.colors.unavailable}
            style={{ transform: [{ scaleX: 1.6 }, { scaleY: 1.6 }] }}
            testID="availability-toggle"
          />
        </View>

        {/* Stats */}
        <View style={styles.statsCard} testID="stats-card">
          <Ionicons name="thumbs-up" size={32} color={theme.colors.marigold} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.statsLabel}>{kn.thumbs_up_received}</Text>
            <Text style={styles.statsValue} testID="thumbs-up-count">
              {worker.thumbs_up_count}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, fontSize: theme.font.body, color: theme.colors.textMed },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: theme.spacing.md,
    backgroundColor: theme.colors.header,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: theme.font.h3,
    fontWeight: "800",
    color: theme.colors.textHigh,
  },
  scroll: { padding: theme.spacing.md, paddingBottom: 64 },
  profileCard: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  avatarWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.header,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: theme.colors.primary,
    marginBottom: 12,
  },
  avatar: { width: "100%", height: "100%" },
  name: {
    fontSize: theme.font.h2,
    fontWeight: "800",
    color: theme.colors.textHigh,
    marginBottom: 4,
  },
  area: { fontSize: theme.font.body, color: theme.colors.textMed, marginBottom: 8 },
  skills: {
    fontSize: theme.font.body,
    color: theme.colors.primary,
    fontWeight: "700",
    marginBottom: 6,
  },
  rate: {
    fontSize: theme.font.bodyLg,
    color: theme.colors.textHigh,
    fontWeight: "800",
  },
  availCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 2,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  availRow: { flexDirection: "row", alignItems: "center", flex: 1 },
  statusDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginRight: 12,
  },
  availText: {
    fontSize: theme.font.h3,
    fontWeight: "800",
    flex: 1,
  },
  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  statsLabel: { fontSize: theme.font.body, color: theme.colors.textMed },
  statsValue: {
    fontSize: theme.font.h2,
    fontWeight: "800",
    color: theme.colors.textHigh,
  },
});
