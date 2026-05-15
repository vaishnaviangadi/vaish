// Bilingual strings: Kannada (kn) + English (en)
export type Lang = "kn" | "en";

export type SkillKey = "cleaning" | "gardening" | "cooking" | "driving" | "childcare";

export const SKILLS: SkillKey[] = ["cleaning", "gardening", "cooking", "driving", "childcare"];

const dict = {
  appName: { kn: "ಮನೆ-ಕೆಲಸ", en: "Mane-Kelsa" },
  tagline: {
    kn: "ನಿಮ್ಮ ನೆರೆಹೊರೆಯ ಡಿಜಿಟಲ್ ನಾಕಾ",
    en: "Your neighbourhood digital naka",
  },
  selectLanguage: { kn: "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ", en: "Choose Language" },
  continue: { kn: "ಮುಂದುವರಿಯಿರಿ", en: "Continue" },
  loginTitle: { kn: "ಲಾಗಿನ್ ಮಾಡಿ", en: "Login" },
  name: { kn: "ಹೆಸರು", en: "Name" },
  phone: { kn: "ಫೋನ್ ನಂಬರ್", en: "Phone Number" },
  enterName: { kn: "ನಿಮ್ಮ ಹೆಸರು ಹಾಕಿ", en: "Enter your name" },
  enterPhone: { kn: "10 ಅಂಕಿಗಳ ಫೋನ್ ನಂಬರ್", en: "10 digit phone number" },
  iAm: { kn: "ನಾನು", en: "I am a" },
  worker: { kn: "ಕೆಲಸಗಾರ", en: "Worker" },
  employer: { kn: "ಉದ್ಯೋಗದಾತ", en: "Employer" },
  workerDesc: {
    kn: "ನಾನು ಕೆಲಸಕ್ಕೆ ಲಭ್ಯವಿರುತ್ತೇನೆ",
    en: "I am available for work",
  },
  employerDesc: {
    kn: "ನನಗೆ ಕೆಲಸಗಾರ ಬೇಕು",
    en: "I need a worker",
  },
  // Skills
  cleaning: { kn: "ಸ್ವಚ್ಛಗೊಳಿಸುವಿಕೆ", en: "Cleaning" },
  gardening: { kn: "ತೋಟಗಾರಿಕೆ", en: "Gardening" },
  cooking: { kn: "ಅಡುಗೆ", en: "Cooking" },
  driving: { kn: "ಡ್ರೈವಿಂಗ್", en: "Driving" },
  childcare: { kn: "ಮಕ್ಕಳ ಆರೈಕೆ", en: "Childcare" },
  // Worker setup
  setupProfile: { kn: "ಪ್ರೊಫೈಲ್ ಸಿದ್ಧಪಡಿಸಿ", en: "Setup Profile" },
  yourSkill: { kn: "ನಿಮ್ಮ ಕೌಶಲ್ಯ", en: "Your Skill" },
  dailyRate: { kn: "ದಿನದ ದರ (₹)", en: "Daily Rate (₹)" },
  area: { kn: "ಪ್ರದೇಶ / ಬೀದಿ", en: "Area / Street" },
  enterArea: { kn: "ಉದಾ: ಜಯನಗರ", en: "e.g., Jayanagar" },
  selectPhoto: { kn: "ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ", en: "Choose Photo" },
  save: { kn: "ಉಳಿಸಿ", en: "Save" },
  // Worker dashboard
  available: { kn: "ಲಭ್ಯವಿದೆ", en: "Available" },
  notAvailable: { kn: "ಲಭ್ಯವಿಲ್ಲ", en: "Not Available" },
  iAmAvailableToday: {
    kn: "ನಾನು ಇಂದು ಲಭ್ಯವಿದ್ದೇನೆ",
    en: "I am available today",
  },
  tapToToggle: { kn: "ಬದಲಿಸಲು ಒತ್ತಿ", en: "Tap to toggle" },
  myRatings: { kn: "ನನ್ನ ರೇಟಿಂಗ್‌ಗಳು", en: "My Ratings" },
  editProfile: { kn: "ಪ್ರೊಫೈಲ್ ತಿದ್ದಿರಿ", en: "Edit Profile" },
  // Employer home
  findWorkers: { kn: "ಕೆಲಸಗಾರರನ್ನು ಹುಡುಕಿ", en: "Find Workers" },
  searchArea: { kn: "ಪ್ರದೇಶದಿಂದ ಹುಡುಕಿ", en: "Search by area" },
  all: { kn: "ಎಲ್ಲಾ", en: "All" },
  availableOnly: { kn: "ಲಭ್ಯವಿರುವವರು ಮಾತ್ರ", en: "Available only" },
  call: { kn: "ಕರೆ ಮಾಡಿ", en: "Call" },
  perDay: { kn: "/ ದಿನ", en: "/ day" },
  noWorkers: { kn: "ಯಾವುದೇ ಕೆಲಸಗಾರರು ಸಿಗಲಿಲ್ಲ", en: "No workers found" },
  thumbsUp: { kn: "ಶ್ಲಾಘನೆ", en: "Thumbs Up" },
  logout: { kn: "ಲಾಗ್‌ಔಟ್", en: "Logout" },
  online: { kn: "ಆನ್‌ಲೈನ್", en: "ONLINE" },
  offline: { kn: "ಆಫ್‌ಲೈನ್", en: "OFFLINE" },
  // Errors / general
  error: { kn: "ದೋಷ", en: "Error" },
  loading: { kn: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...", en: "Loading..." },
  fillAll: { kn: "ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ", en: "Please fill all details" },
  rated: { kn: "ಶ್ಲಾಘಿಸಲಾಗಿದೆ!", en: "Rated!" },
  alreadyRated: { kn: "ಈಗಾಗಲೇ ಶ್ಲಾಘಿಸಲಾಗಿದೆ", en: "Already rated" },
  callFailed: { kn: "ಕರೆ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ", en: "Could not place call" },
  filterBySkill: { kn: "ಕೌಶಲ್ಯದಿಂದ ಫಿಲ್ಟರ್", en: "Filter by skill" },
};

export type Dict = typeof dict;
export type DictKey = keyof Dict;

export function t(key: DictKey, lang: Lang): string {
  return dict[key][lang];
}

export default dict;
