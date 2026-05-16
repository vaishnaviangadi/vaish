// Index / Role selection screen
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { kn } from "@/src/i18n/kn";
import { theme } from "@/src/theme";
import { storage } from "@/src/utils/storage";

export default function Index() {
  const router = useRouter();
  const [workerId, setWorkerId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const id = await storage.getItem<string>("worker_id", "");
      if (id) setWorkerId(id);
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerWrap}>
          <Image
            source={{
              uri: "https://static.prod-images.emergentagent.com/jobs/0ef95ac8-d7ab-4866-a078-25812f43d972/images/d43a73aab530826dbc59ffaa686031607123fa3d3fb536ccc2bbaaa9922c80b4.png",
            }}
            style={styles.headerBg}
            resizeMode="cover"
          />
          <View style={styles.headerOverlay}>
            <Text style={styles.brand} testID="app-title">
              {kn.app_name}
            </Text>
            <Text style={styles.tagline} testID="app-tagline">
              {kn.tagline}
            </Text>
          </View>
        </View>

        <Text style={styles.question} testID="who-are-you">
          {kn.who_are_you}
        </Text>

        <TouchableOpacity
          style={[styles.card, styles.cardWorker]}
          testID="role-worker-btn"
          activeOpacity={0.85}
          onPress={() => {
            if (workerId) {
              router.push("/worker-dashboard");
            } else {
              router.push("/register");
            }
          }}
        >
          <View style={styles.cardIconWrap}>
            <Ionicons name="construct" size={48} color={theme.colors.primary} />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{kn.i_am_worker}</Text>
            <Text style={styles.cardSubtitle}>{kn.i_am_worker_subtitle}</Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={36}
            color={theme.colors.primary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, styles.cardEmployer]}
          testID="role-employer-btn"
          activeOpacity={0.85}
          onPress={() => router.push("/employer-home")}
        >
          <View style={styles.cardIconWrap}>
            <Ionicons name="home" size={48} color={theme.colors.marigold} />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{kn.i_am_employer}</Text>
            <Text style={styles.cardSubtitle}>{kn.i_am_employer_subtitle}</Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={36}
            color={theme.colors.marigold}
          />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { padding: theme.spacing.md, paddingBottom: 48 },
  headerWrap: {
    height: 200,
    borderRadius: theme.radius.xl,
    overflow: "hidden",
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  headerBg: { position: "absolute", width: "100%", height: "100%", opacity: 0.35 },
  headerOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.header + "AA",
  },
  brand: {
    fontSize: 44,
    fontWeight: "900",
    color: theme.colors.primary,
    marginBottom: 6,
  },
  tagline: {
    fontSize: theme.font.body,
    color: theme.colors.textHigh,
    textAlign: "center",
    fontWeight: "600",
  },
  question: {
    fontSize: theme.font.h2,
    fontWeight: "800",
    color: theme.colors.textHigh,
    marginBottom: theme.spacing.lg,
    textAlign: "center",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 2,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    minHeight: 110,
  },
  cardWorker: { borderColor: theme.colors.primary },
  cardEmployer: { borderColor: theme.colors.marigold },
  cardIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.header,
    justifyContent: "center",
    alignItems: "center",
    marginRight: theme.spacing.md,
  },
  cardText: { flex: 1 },
  cardTitle: {
    fontSize: theme.font.h3,
    fontWeight: "800",
    color: theme.colors.textHigh,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: theme.font.small + 2,
    color: theme.colors.textMed,
    fontWeight: "500",
  },
});
