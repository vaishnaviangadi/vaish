import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useApp } from "@/src/context";
import { COLORS } from "@/src/theme";

export default function Index() {
  const router = useRouter();
  const { user, ready } = useApp();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/language");
    } else if (user.role === "worker") {
      router.replace("/worker-dashboard");
    } else {
      router.replace("/employer-home");
    }
  }, [ready, user, router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
  },
});
