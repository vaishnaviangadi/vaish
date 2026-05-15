# Mane-Kelsa (ಮನೆ-ಕೆಲಸ) - PRD

## Overview
Hyper-local work directory (Digital Naka) for domestic workers and gardeners in small Indian towns. Connects local workers with employers needing 2-hour or full-day help. Bilingual (Kannada + English).

## Tech Stack
- Frontend: Expo Router (React Native, web preview)
- Backend: FastAPI + MongoDB (motor)
- Real-time: WebSockets at `/api/ws` (broadcasts availability & rating updates)
- Storage: `@/src/utils/storage` (AsyncStorage / SecureStore on native, localStorage on web)

## Personas
- **Worker**: Lists services, toggles "I am available today", receives calls and thumbs-ups.
- **Employer**: Browses nearby workers, filters by skill/area, one-tap calls, gives thumbs-up.

## Features
1. Language selection (Kannada / English) — first launch
2. Login (phone + name + role, no password)
3. Worker profile setup: avatar selection (preset photos), skill, daily rate, area
4. Worker dashboard: large availability toggle, profile card, rating count
5. Employer home: searchable/filterable list of workers, sorted by area match
6. Worker card: photo, name, skill, rate, area, ONLINE/OFFLINE badge, thumbs-up + Call buttons
7. One-tap calling via `tel:` URL
8. Thumbs-up rating (one per employer per worker)
9. Real-time availability & rating updates via WebSocket broadcasts
10. Language toggle persisted across sessions
11. Auto-seed sample workers in Kannada on first startup

## Backend API
- `GET /api/` – health check
- `POST /api/auth/login` – { phone, name, role } → user
- `GET /api/workers?skill=&area=&available_only=` – list workers, sorted by area match
- `GET /api/workers/by-user/{user_id}` – worker profile by user
- `GET /api/workers/{worker_id}` – worker by id
- `POST /api/workers` – create/upsert worker profile
- `PUT /api/workers/{worker_id}/availability` – toggle online status (broadcasts WS)
- `POST /api/workers/{worker_id}/thumbs-up` – rate worker (broadcasts WS)
- `POST /api/seed` – seed sample data
- `WS /api/ws` – real-time updates

## Business Value
Self-employment growth in tier-3 towns by digitizing the informal labour market. Workers get steady streams of local opportunities; employers find vetted local help instantly. Future monetisation: featured worker placement (₹50/week for top of area listings) and SMS booking confirmations.

## Data Model (Mongo)
- `users`: { id, phone, name, role, created_at }
- `workers`: { id, user_id, name, phone, skill, daily_rate, area, photo, available, thumbs_up, rated_by[], created_at, updated_at }
