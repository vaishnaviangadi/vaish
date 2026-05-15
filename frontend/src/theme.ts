import { Ionicons } from "@expo/vector-icons";

export const SKILL_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  cleaning: "sparkles",
  gardening: "leaf",
  cooking: "restaurant",
  driving: "car",
  childcare: "happy",
};

export const COLORS = {
  bg: "#F5F5F0",
  surface: "#FFFFFF",
  textPrimary: "#1C1917",
  textSecondary: "#44403C",
  textInverse: "#FFFFFF",
  primary: "#C2410C",
  primaryHover: "#9A3412",
  available: "#15803D",
  availableDark: "#166534",
  unavailable: "#78716C",
  unavailableDark: "#57534E",
  call: "#047857",
  thumbsUp: "#D97706",
  border: "#E7E5E4",
  borderStrong: "#D6D3D1",
};

export const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1614025000673-edf238aaf5d4?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
  "https://images.unsplash.com/photo-1651001525995-b7171e96eef8?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
  "https://images.pexels.com/photos/14796899/pexels-photo-14796899.jpeg?auto=compress&cs=tinysrgb&w=400",
  "https://images.unsplash.com/photo-1635341540339-383762dc889e?crop=entropy&cs=srgb&fm=jpg&w=400&q=80",
];
