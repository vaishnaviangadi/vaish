// API client for Mane-Kelsa backend
const BASE = (process.env.EXPO_PUBLIC_BACKEND_URL ?? "") + "/api";

export type Worker = {
  id: string;
  name: string;
  phone: string;
  photo_base64?: string | null;
  skills: string[];
  daily_rate: number;
  area: string;
  latitude: number;
  longitude: number;
  is_available: boolean;
  thumbs_up_count: number;
  last_updated: string;
};

export type WorkerCreate = Omit<
  Worker,
  "id" | "is_available" | "thumbs_up_count" | "last_updated"
>;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export const api = {
  createWorker: (body: WorkerCreate) =>
    request<Worker>("/workers", { method: "POST", body: JSON.stringify(body) }),

  getWorker: (id: string) => request<Worker>(`/workers/${id}`),

  updateWorker: (id: string, body: Partial<WorkerCreate>) =>
    request<Worker>(`/workers/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  toggleAvailability: (id: string, is_available: boolean) =>
    request<Worker>(`/workers/${id}/availability`, {
      method: "PUT",
      body: JSON.stringify({ is_available }),
    }),

  nearby: (lat: number, lon: number, availableOnly = true) =>
    request<Worker[]>(
      `/workers/nearby?lat=${lat}&lon=${lon}&available_only=${availableOnly}`,
    ),

  rate: (worker_id: string, employer_phone: string) =>
    request<{ success: boolean; thumbs_up_count: number }>(
      `/workers/${worker_id}/rating`,
      {
        method: "POST",
        body: JSON.stringify({ worker_id, employer_phone }),
      },
    ),
};
