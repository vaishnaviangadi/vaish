import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useApp } from "@/src/context";
import { COLORS } from "@/src/theme";
import { t } from "@/src/i18n";

export default function LanguageScreen() {
  const router = useRouter();
  const { lang, setLang } = useApp();

  const choose = async (l: "kn" | "en") => {
    await setLang(l);
    router.replace("/login");
  };

  return (
    <SafeAreaView style={styles.safe} testID="language-screen">
      <View style={styles.container}>
        <View style={styles.heroWrap}>
          <Image
            source={{
              uri: "https://static.prod-images.emergentagent.com/jobs/7813f005-34a7-4562-a352-86646547c446/images/e2727b43374dcf18a9d416172fe33897446ecab45bb1ce15e8c9693d014b881e.png",
            }}
            style={styles.logo}
          />
          <Text style={styles.appName} testID="app-name-kn">
            ಮನೆ-ಕೆಲಸ
          </Text>
          <Text style={styles.appNameEn}>Mane-Kelsa</Text>
          <Text style={styles.tagline}>
            {t("tagline", "kn")} · {t("tagline", "en")}
          </Text>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.prompt}>
            {t("selectLanguage", "kn")} / {t("selectLanguage", "en")}
          </Text>

          <TouchableOpacity
            testID="lang-kn-btn"
            style={[styles.langBtn, lang === "kn" && styles.langBtnActive]}
            onPress={() => choose("kn")}
            activeOpacity={0.85}
          >
            <Text style={styles.langTextKn}>ಕನ್ನಡ</Text>
            <Text style={styles.langSubText}>Kannada</Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="lang-en-btn"
            style={[styles.langBtn, lang === "en" && styles.langBtnActive]}
            onPress={() => choose("en")}
            activeOpacity={0.85}
          >
            <Text style={styles.langTextKn}>English</Text>
            <Text style={styles.langSubText}>ಇಂಗ್ಲಿಷ್</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: 24, justifyContent: "space-between" },
  heroWrap: { alignItems: "center", marginTop: 32 },
  logo: { width: 120, height: 120, borderRadius: 24, marginBottom: 16 },
  appName: {
    fontSize: 44,
    fontWeight: "900",
    color: COLORS.primary,
    letterSpacing: -0.5,
  },
  appNameEn: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  tagline: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 12,
    paddingHorizontal: 16,
  },
  bottom: { gap: 16 },
  prompt: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
    marginBottom: 8,
  },
  langBtn: {
    height: 80,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  langBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
  },
  langTextKn: { fontSize: 28, fontWeight: "800", color: COLORS.textPrimary },
  langSubText: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
});
