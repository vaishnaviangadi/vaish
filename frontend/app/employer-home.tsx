// Employer home: nearby workers list
import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";

import { kn, SKILL_OPTIONS } from "@/src/i18n/kn";
import { theme } from "@/src/theme";
import { api, Worker } from "@/src/api";

// Buggy distance helper used to render distance label
// (same flawed formula as the backend — left intentionally)
function flatDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  return Math.sqrt((lat1 - lat2) ** 2 + (lon1 - lon2) ** 2) * 111;
}

export default function EmployerHome() {
  const router = useRouter();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [permDenied, setPermDenied] = useState(false);

  const fetchWorkers = useCallback(
    async (lat: number, lon: number) => {
      try {
        const list = await api.nearby(lat, lon, true);
        setWorkers(list);
      } catch (e: any) {
        Alert.alert(kn.error, String(e?.message ?? e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  const init = useCallback(async () => {
    const { status, canAskAgain } =
      await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setPermDenied(true);
      setLoading(false);
      if (!canAskAgain) {
        // user blocked – they can use Open Settings below
      }
      return;
    }
    setPermDenied(false);
    const pos = await Location.getCurrentPositionAsync({});
    setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    fetchWorkers(pos.coords.latitude, pos.coords.longitude);
  }, [fetchWorkers]);

  useEffect(() => {
    init();
  }, [init]);

  const onRefresh = () => {
    if (!coords) return;
    setRefreshing(true);
    fetchWorkers(coords.lat, coords.lon);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>{kn.loading_workers}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (permDenied) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Ionicons name="location-outline" size={64} color={theme.colors.primary} />
          <Text style={styles.permTitle}>{kn.location_permission_needed}</Text>
          <Text style={styles.permMsg}>{kn.location_permission_msg}</Text>
          <TouchableOpacity
            style={styles.permBtn}
            onPress={() => Linking.openSettings()}
            testID="open-settings-btn"
          >
            <Text style={styles.permBtnText}>{kn.open_settings}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.permBtn, { backgroundColor: theme.colors.marigold, marginTop: 12 }]}
            onPress={init}
            testID="retry-perm-btn"
          >
            <Text style={styles.permBtnText}>{kn.retry}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace("/")} testID="back-btn">
          <Ionicons name="arrow-back" size={28} color={theme.colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{kn.nearby_workers}</Text>
        <TouchableOpacity onPress={onRefresh} testID="refresh-btn">
          <Ionicons name="refresh" size={28} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={workers}
        keyExtractor={(w) => w.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={64} color={theme.colors.unavailable} />
            <Text style={styles.emptyText}>{kn.no_workers_nearby}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const skillLabels = item.skills
            .map((s) => SKILL_OPTIONS.find((o) => o.key === s)?.label ?? s)
            .join(", ");
          const dist = coords
            ? flatDistance(coords.lat, coords.lon, item.latitude, item.longitude)
            : 0;
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push(`/worker/${item.id}`)}
              testID={`worker-card-${item.id}`}
              activeOpacity={0.85}
            >
              <View style={styles.avatarWrap}>
                {item.photo_base64 ? (
                  <Image
                    source={{ uri: `data:image/jpeg;base64,${item.photo_base64}` }}
                    style={styles.avatar}
                  />
                ) : (
                  <Ionicons name="person" size={40} color={theme.colors.primary} />
                )}
              </View>
              <View style={styles.cardBody}>
                <View style={styles.row}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View style={styles.statusBadge}>
                    <View style={styles.dotGreen} />
                    <Text style={styles.statusBadgeText}>
                      {kn.available_today}
                    </Text>
                  </View>
                </View>
                <Text style={styles.skills} numberOfLines={1}>
                  {skillLabels}
                </Text>
                <View style={styles.row}>
                  <Text style={styles.area}>
                    <Ionicons name="location" size={14} color={theme.colors.earth} />{" "}
                    {item.area} · {dist.toFixed(1)} {kn.distance_unit}
                  </Text>
                </View>
                <Text style={styles.rate}>
                  {kn.rupees} {item.daily_rate} / {kn.daily_rate}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={28} color={theme.colors.primary} />
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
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
  headerTitle: { fontSize: theme.font.h3, fontWeight: "800", color: theme.colors.textHigh },
  list: { padding: theme.spacing.md, paddingBottom: 64, gap: 12 },
  empty: { alignItems: "center", paddingVertical: 64, gap: 12 },
  emptyText: { fontSize: theme.font.body, color: theme.colors.textMed, fontWeight: "600" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    minHeight: 110,
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.header,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: theme.colors.primary,
    marginRight: theme.spacing.md,
  },
  avatar: { width: "100%", height: "100%" },
  cardBody: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  name: { fontSize: theme.font.h3, fontWeight: "800", color: theme.colors.textHigh, flexShrink: 1 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  dotGreen: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.available },
  statusBadgeText: { fontSize: 12, color: theme.colors.available, fontWeight: "700" },
  skills: { fontSize: theme.font.body, color: theme.colors.primary, fontWeight: "700", marginBottom: 4 },
  area: { fontSize: theme.font.small + 2, color: theme.colors.textMed },
  rate: { fontSize: theme.font.body, color: theme.colors.textHigh, fontWeight: "800", marginTop: 2 },
  permTitle: { fontSize: theme.font.h2, fontWeight: "800", marginTop: 16, color: theme.colors.textHigh, textAlign: "center" },
  permMsg: { fontSize: theme.font.body, color: theme.colors.textMed, textAlign: "center", marginTop: 8, marginBottom: 16 },
  permBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 28,
    height: 56,
    borderRadius: theme.radius.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  permBtnText: { color: "#fff", fontSize: theme.font.button, fontWeight: "800" },
});
