# Mane-Kelsa Test Notes

## Intentional Bugs (DO NOT FIX during MVP test)
These are deliberately introduced for educational/debugging purposes per the user's request:

1. **Stale availability UI** — Worker dashboard uses local `availableLocal` state on toggle but never re-fetches `worker` after the PUT, so the "last_updated" + worker.is_available used elsewhere can be stale. Backend also intentionally does not update `last_updated` on availability toggle.
2. **Buggy distance sort** — `calc_distance_km` in backend (and `flatDistance` in frontend) uses Pythagorean distance on raw degrees × 111, not haversine. Workers are not truly sorted by nearest area.
3. **Rating spam** — `POST /api/workers/{id}/rating` does not deduplicate by `employer_phone`. Same employer can spam Thumbs Up infinitely. Frontend also does not lock the button after first tap.
4. **No phone validation** — `POST /api/workers` accepts any string as phone (no E.164 / Indian 10-digit check).
5. **No daily auto-reset of availability** — availability never resets at end of day.

These bugs ARE NOT to be reported as failures.

## What MUST work
- Role selection navigation
- Worker registration (POST /api/workers) with all fields, photo optional
- Worker dashboard loading by stored worker_id, toggling availability calls API
- Employer home: location permission flow, /api/workers/nearby returns list
- Worker detail: GET /api/workers/{id}, Call button uses tel: URL, Thumbs Up POST works
- Full Kannada UI
