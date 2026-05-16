# Mane-Kelsa — PRD

## Vision
A Hyper-Local Work Directory ("Digital Naka") for domestic workers and gardeners in tier-3 Indian towns. Workers list services & daily availability; nearby residents discover, call, and rate them.

## Personas
1. **Worker** (semi-literate, Kannada speaker): publishes skill, photo, daily rate; toggles "available today".
2. **Employer** (local resident): browses available workers near them, taps to call, gives Thumbs Up.

## Core Flows
1. **Role Selection** → Worker or Employer
2. **Worker Registration** → photo, name, phone, daily_rate, area, skills, GPS captured
3. **Worker Dashboard** → profile, availability switch, thumbs_up count
4. **Employer Home** → GPS-aware nearby worker list, sorted by distance
5. **Worker Detail** → big green Call button (tel:), Thumbs Up button

## Tech Stack
- Backend: FastAPI + MongoDB (motor)
- Frontend: Expo SDK 54 + expo-router, expo-location, expo-image-picker
- Storage: photo as base64 on the worker doc
- Real-time: pull-to-refresh polling (Firebase not used)
- Localization: 100% Kannada UI strings in `/app/frontend/src/i18n/kn.ts`
- Design: warm terracotta/marigold palette, 64px+ tap targets, 2px borders, icon+text pairing

## API Endpoints
| Method | Path | Purpose |
|---|---|---|
| POST | /api/workers | Register worker |
| GET | /api/workers | List all workers |
| GET | /api/workers/{id} | Get one worker |
| PUT | /api/workers/{id} | Edit profile |
| PUT | /api/workers/{id}/availability | Flip is_available |
| GET | /api/workers/nearby?lat=&lon=&available_only= | Sorted nearby list |
| POST | /api/workers/{id}/rating | Add Thumbs Up |

## Permissions (Android)
ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION, CAMERA, READ_EXTERNAL_STORAGE, CALL_PHONE

## Intentional Bugs (per user request — for learning/debugging)
1. Worker dashboard shows stale availability after toggle (no re-fetch).
2. Distance sort uses flat-plane Pythagorean × 111, not haversine.
3. Thumbs-Up endpoint has no employer dedup → spammable.
4. Backend accepts any phone string (no format validation).
5. Availability never auto-resets at end of day.

These are documented in `/app/test_result.md` and are not defects.
