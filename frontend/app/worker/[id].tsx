// Worker detail screen with Call & Thumbs Up
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Linking,
  Alert,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { kn, SKILL_OPTIONS } from "@/src/i18n/kn";
import { theme } from "@/src/theme";
import { api, Worker } from "@/src/api";

export default function WorkerDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(false);
  // INTENTIONAL BUG #3: We don't track locally whether the employer has
  // already given a thumbs-up. The button stays enabled and can be spammed.

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const w = await api.getWorker(id);
        setWorker(w);
      } catch (e: any) {
        Alert.alert(kn.error, String(e?.message ?? e));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const callWorker = async () => {
    if (!worker) return;
    // Uses tel: URL — Android Linking maps this to ACTION_DIAL intent
    const url = `tel:${worker.phone}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      Linking.openURL(url);
    } else if (Platform.OS === "web") {
      Alert.alert(kn.call_now, worker.phone);
    } else {
      Alert.alert(kn.error, kn.call_now);
    }
  };

  const giveThumbsUp = async () => {
    if (!worker || rating) return;
    setRating(true);
    try {
      const res = await api.rate(worker.id, "anonymous");
      setWorker({ ...worker, thumbs_up_count: res.thumbs_up_count });
      Alert.alert(kn.success, kn.thumbs_up_given);
    } catch (e: any) {
      Alert.alert(kn.error, String(e?.message ?? e));
    } finally {
      setRating(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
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
        <TouchableOpacity onPress={() => router.back()} testID="back-btn">
          <Ionicons name="arrow-back" size={28} color={theme.colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{worker.name}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profile}>
          <View style={styles.avatarWrap}>
            {worker.photo_base64 ? (
              <Image
                source={{ uri: `data:image/jpeg;base64,${worker.photo_base64}` }}
                style={styles.avatar}
              />
            ) : (
              <Ionicons name="person" size={80} color={theme.colors.primary} />
            )}
          </View>

          <Text style={styles.name}>{worker.name}</Text>

          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: worker.is_available
                    ? "#E8F5E9"
                    : "#ECEFF1",
                },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: worker.is_available
                      ? theme.colors.available
                      : theme.colors.unavailable,
                  },
                ]}
              />
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: worker.is_available
                      ? theme.colors.available
                      : theme.colors.unavailable,
                  },
                ]}
                testID="worker-availability-badge"
              >
                {worker.is_available ? kn.available_today : kn.not_available}
              </Text>
            </View>
          </View>

          <View style={styles.infoBlock}>
            <View style={styles.infoRow}>
              <Ionicons name="construct" size={22} color={theme.colors.primary} />
              <Text style={styles.infoLabel}>{kn.skills}</Text>
              <Text style={styles.infoValue}>{skillLabels}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="cash" size={22} color={theme.colors.marigold} />
              <Text style={styles.infoLabel}>{kn.daily_rate}</Text>
              <Text style={styles.infoValue}>
                {kn.rupees} {worker.daily_rate}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="location" size={22} color={theme.colors.earth} />
              <Text style={styles.infoLabel}>{kn.area_street}</Text>
              <Text style={styles.infoValue}>{worker.area}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons
                name="thumbs-up"
                size={22}
                color={theme.colors.marigold}
              />
              <Text style={styles.infoLabel}>{kn.thumbs_up_received}</Text>
              <Text style={styles.infoValue} testID="thumbs-up-count">
                {worker.thumbs_up_count}
              </Text>
            </View>
          </View>
        </View>

        {/* Call button - large, green */}
        <TouchableOpacity
          style={styles.callBtn}
          onPress={callWorker}
          testID="call-btn"
          activeOpacity={0.85}
        >
          <Ionicons name="call" size={32} color="#fff" />
          <Text style={styles.callBtnText}>
            {kn.call_now} - {worker.phone}
          </Text>
        </TouchableOpacity>

        {/* Thumbs Up button */}
        <TouchableOpacity
          style={styles.rateBtn}
          onPress={giveThumbsUp}
          disabled={rating}
          testID="thumbs-up-btn"
          activeOpacity={0.85}
        >
          {rating ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <>
              <Ionicons name="thumbs-up" size={28} color={theme.colors.primary} />
              <Text style={styles.rateBtnText}>{kn.give_thumbs_up}</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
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
  scroll: { padding: theme.spacing.md, paddingBottom: 64 },
  profile: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  avatarWrap: {
    width: 150,
    height: 150,
    borderRadius: 75,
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
    fontSize: theme.font.h1,
    fontWeight: "800",
    color: theme.colors.textHigh,
    marginBottom: 8,
  },
  badgeRow: { flexDirection: "row", marginBottom: theme.spacing.md },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 8,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  badgeText: { fontSize: theme.font.body, fontWeight: "800" },
  infoBlock: { width: "100%", gap: 12 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: { fontSize: theme.font.body, color: theme.colors.textMed, fontWeight: "600", flex: 1 },
  infoValue: { fontSize: theme.font.body, color: theme.colors.textHigh, fontWeight: "800" },
  callBtn: {
    backgroundColor: theme.colors.available,
    height: 72,
    borderRadius: theme.radius.xl,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginBottom: theme.spacing.md,
  },
  callBtnText: { color: "#fff", fontSize: theme.font.button, fontWeight: "800" },
  rateBtn: {
    backgroundColor: theme.colors.header,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    height: 64,
    borderRadius: theme.radius.lg,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  rateBtnText: { color: theme.colors.primary, fontSize: theme.font.button, fontWeight: "800" },
});
