import { storage } from "./utils/storage";

export const API = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;
export const WS_URL = `${(process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(
  /^http/,
  "ws"
)}/api/ws`;

export interface User {
  id: string;
  phone: string;
  name: string;
  role: "worker" | "employer";
}

export interface Worker {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  skill: string;
  daily_rate: number;
  area: string;
  photo: string;
  available: boolean;
  thumbs_up: number;
  rated_by: string[];
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`HTTP ${res.status}: ${txt}`);
  }
  return res.json();
}

export const api = {
  login: (phone: string, name: string, role: "worker" | "employer") =>
    req<User>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ phone, name, role }),
    }),
  listWorkers: (params: {
    skill?: string;
    area?: string;
    available_only?: boolean;
  }) => {
    const q = new URLSearchParams();
    if (params.skill && params.skill !== "all") q.set("skill", params.skill);
    if (params.area) q.set("area", params.area);
    if (params.available_only) q.set("available_only", "true");
    return req<Worker[]>(`/workers?${q.toString()}`);
  },
  getWorkerByUser: (userId: string) =>
    req<Worker | null>(`/workers/by-user/${userId}`),
  upsertWorker: (data: {
    user_id: string;
    name: string;
    phone: string;
    skill: string;
    daily_rate: number;
    area: string;
    photo: string;
    available: boolean;
  }) =>
    req<Worker>("/workers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  setAvailability: (workerId: string, available: boolean) =>
    req<Worker>(`/workers/${workerId}/availability`, {
      method: "PUT",
      body: JSON.stringify({ available }),
    }),
  thumbsUp: (workerId: string, employerId: string) =>
    req<Worker>(`/workers/${workerId}/thumbs-up`, {
      method: "POST",
      body: JSON.stringify({ employer_id: employerId }),
    }),
};

// Session helpers
export const session = {
  async getUser(): Promise<User | null> {
    const raw = await storage.getItem("mk_user", "");
    if (!raw || typeof raw !== "string") return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },
  async setUser(u: User) {
    await storage.setItem("mk_user", JSON.stringify(u));
  },
  async clear() {
    await storage.removeItem("mk_user");
  },
  async getLang(): Promise<"kn" | "en"> {
    const v = await storage.getItem("mk_lang", "kn");
    return v === "en" ? "en" : "kn";
  },
  async setLang(lang: "kn" | "en") {
    await storage.setItem("mk_lang", lang);
  },
};
