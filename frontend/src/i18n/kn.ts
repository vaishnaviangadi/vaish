// Kannada localization strings for Mane-Kelsa
export const kn = {
  app_name: "ಮನೆ-ಕೆಲಸ",
  tagline: "ಡಿಜಿಟಲ್ ನಾಕಾ - ಹತ್ತಿರದ ಕೆಲಸಗಾರರನ್ನು ಹುಡುಕಿ",
  // Role selection
  who_are_you: "ನೀವು ಯಾರು?",
  i_am_worker: "ನಾನು ಕೆಲಸಗಾರ",
  i_am_worker_subtitle: "ನನ್ನ ಸೇವೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿ",
  i_am_employer: "ನಾನು ಕೆಲಸ ಕೊಡುವವನು",
  i_am_employer_subtitle: "ಹತ್ತಿರದ ಕೆಲಸಗಾರರನ್ನು ಹುಡುಕಿ",
  // Worker dashboard
  worker_dashboard: "ಕೆಲಸಗಾರನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
  available_today: "ಇಂದು ಲಭ್ಯವಿದೆ",
  not_available: "ಲಭ್ಯವಿಲ್ಲ",
  toggle_availability: "ಲಭ್ಯತೆ ಬದಲಾಯಿಸಿ",
  thumbs_up_received: "ಉತ್ತಮ ಕೆಲಸ ಸ್ವೀಕರಿಸಿದೆ",
  edit_profile: "ಪ್ರೊಫೈಲ್ ತಿದ್ದಿರಿ",
  // Registration
  register_worker: "ಕೆಲಸಗಾರನಾಗಿ ನೋಂದಾಯಿಸಿ",
  full_name: "ಪೂರ್ಣ ಹೆಸರು",
  phone_number: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
  daily_rate: "ದೈನಂದಿನ ಕೂಲಿ",
  rupees: "ರೂ.",
  area_street: "ಪ್ರದೇಶ / ಬೀದಿ",
  select_skills: "ಕೌಶಲ್ಯಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ",
  skills: "ಕೌಶಲ್ಯಗಳು",
  cleaning: "ಸ್ವಚ್ಛಗೊಳಿಸುವಿಕೆ",
  gardening: "ತೋಟಗಾರಿಕೆ",
  cooking: "ಅಡುಗೆ",
  driving: "ಚಾಲಕ",
  add_photo: "ಫೋಟೋ ಸೇರಿಸಿ",
  retake_photo: "ಮತ್ತೆ ಫೋಟೋ ತೆಗೆಯಿರಿ",
  save_profile: "ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ",
  // Employer home
  nearby_workers: "ಹತ್ತಿರದ ಕೆಲಸಗಾರರು",
  no_workers_nearby: "ಯಾವುದೇ ಕೆಲಸಗಾರರು ಲಭ್ಯವಿಲ್ಲ",
  loading_workers: "ಕೆಲಸಗಾರರನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
  refresh: "ಮತ್ತೆ ಲೋಡ್ ಮಾಡಿ",
  distance_unit: "ಕಿ.ಮೀ ದೂರ",
  // Worker detail
  call_now: "ಕರೆ ಮಾಡಿ",
  give_thumbs_up: "ಉತ್ತಮ ಕೆಲಸ ಎಂದು ರೇಟ್ ಮಾಡಿ",
  thumbs_up_given: "ಧನ್ಯವಾದಗಳು! ರೇಟಿಂಗ್ ಸಲ್ಲಿಸಲಾಗಿದೆ",
  back: "ಹಿಂದೆ",
  // Common
  loading: "ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
  error: "ದೋಷ",
  retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
  success: "ಯಶಸ್ವಿಯಾಗಿದೆ",
  cancel: "ರದ್ದುಮಾಡಿ",
  required_field: "ಈ ಕ್ಷೇತ್ರ ಅಗತ್ಯವಿದೆ",
  location_permission_needed: "ಸ್ಥಳದ ಅನುಮತಿ ಬೇಕು",
  location_permission_msg: "ಹತ್ತಿರದ ಕೆಲಸಗಾರರನ್ನು ತೋರಿಸಲು ನಮಗೆ ನಿಮ್ಮ ಸ್ಥಳ ಬೇಕು",
  open_settings: "ಸೆಟ್ಟಿಂಗ್ಸ್ ತೆರೆಯಿರಿ",
  grant_permission: "ಅನುಮತಿ ನೀಡಿ",
};

export type Skill = "cleaning" | "gardening" | "cooking" | "driving";

export const SKILL_OPTIONS: { key: Skill; label: string; icon: string }[] = [
  { key: "cleaning", label: kn.cleaning, icon: "broom" },
  { key: "gardening", label: kn.gardening, icon: "leaf" },
  { key: "cooking", label: kn.cooking, icon: "restaurant" },
  { key: "driving", label: kn.driving, icon: "car" },
];
