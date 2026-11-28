# Orphaned tutorials clean-up — storage files (2026-11-28)

**Project:** West (`zmwckczpxvzgwznxzfov`).
**What:** image / audio files of the orphaned (no creator) **Part A** tutorials, listed *before* their rows were deleted, so they can be removed from Storage afterwards. Leaving them is harmless (unused files).
**How to remove:** Supabase dashboard → **Storage** → bucket → the tutorial's folder (named by tutorial id) → select the files (or the whole folder) → **Delete**. Don't delete via SQL on `storage.objects` — that removes only the database record, not the file.

Only the 2 **AI** tutorials in Part A have files; the 7 YouTube links have none.

| Tutorial | Id (= folder name in both buckets) |
|---|---|
| Anger (public, preview) | `c383580d-b8f5-4b69-819e-f78c34770c43` |
| Self management (private) | `95d71c07-307a-4772-a536-166aefb28c84` |

## Bucket `tutorial-images`
```
c383580d-b8f5-4b69-819e-f78c34770c43/frame-1.png
c383580d-b8f5-4b69-819e-f78c34770c43/frame-2.png
c383580d-b8f5-4b69-819e-f78c34770c43/frame-3.png
95d71c07-307a-4772-a536-166aefb28c84/frame-1.png
95d71c07-307a-4772-a536-166aefb28c84/frame-2.png
95d71c07-307a-4772-a536-166aefb28c84/frame-3.png
95d71c07-307a-4772-a536-166aefb28c84/frame-4.png
```

## Bucket `tutorial-audio`
```
c383580d-b8f5-4b69-819e-f78c34770c43/frame-1.mp3
c383580d-b8f5-4b69-819e-f78c34770c43/frame-2.mp3
c383580d-b8f5-4b69-819e-f78c34770c43/frame-3.mp3
95d71c07-307a-4772-a536-166aefb28c84/frame-1.mp3
95d71c07-307a-4772-a536-166aefb28c84/frame-2.mp3
95d71c07-307a-4772-a536-166aefb28c84/frame-3.mp3
95d71c07-307a-4772-a536-166aefb28c84/frame-4.mp3
```

## Full URLs (as returned by the query)
```
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/c383580d-b8f5-4b69-819e-f78c34770c43/frame-1.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/c383580d-b8f5-4b69-819e-f78c34770c43/frame-2.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/c383580d-b8f5-4b69-819e-f78c34770c43/frame-3.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/95d71c07-307a-4772-a536-166aefb28c84/frame-1.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/95d71c07-307a-4772-a536-166aefb28c84/frame-2.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/95d71c07-307a-4772-a536-166aefb28c84/frame-3.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-images/95d71c07-307a-4772-a536-166aefb28c84/frame-4.png
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/c383580d-b8f5-4b69-819e-f78c34770c43/frame-1.mp3
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/c383580d-b8f5-4b69-819e-f78c34770c43/frame-2.mp3
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/c383580d-b8f5-4b69-819e-f78c34770c43/frame-3.mp3
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/95d71c07-307a-4772-a536-166aefb28c84/frame-1.mp3
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/95d71c07-307a-4772-a536-166aefb28c84/frame-2.mp3
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/95d71c07-307a-4772-a536-166aefb28c84/frame-3.mp3
https://zmwckczpxvzgwznxzfov.supabase.co/storage/v1/object/public/tutorial-audio/95d71c07-307a-4772-a536-166aefb28c84/frame-4.mp3
```

Not included: files of the 6 public approved orphaned tutorials (Part B) — they were not part of this clean-up.

---

# Batch 2 — 4 of the 6 public approved orphaned tutorials (2026-11-28)

Kept: **Ball handling** (`eaa3fb1f-a122-440a-84f1-1a4487e15d5f`) and **golden words** (`92785a43-d539-46b6-9387-8f319aa51022`).
Deleted (rows via the guarded SQL block; 7 learner links went with them):

| Tutorial | Id (= folder name in both buckets) | Slides |
|---|---|---|
| Daily Living: Tooth brush… | `eba303c4-b2bd-47a7-bc68-caa5de695ec3` | 4 |
| hello | `adce5169-8178-4afe-ab32-012e5b8e79d4` | 3 |
| Backward counting | `ac7eb5e8-4730-420a-822c-08915c6a4ced` | 3 |
| Focus | `60d802cf-5c3d-4af4-9bf0-9f1eb6be306f` | 4 |

14 images (`tutorial-images`) + 14 audio files (`tutorial-audio`), same paths with `.png` / `.mp3`:
```
eba303c4-b2bd-47a7-bc68-caa5de695ec3/frame-1 … frame-4
adce5169-8178-4afe-ab32-012e5b8e79d4/frame-1 … frame-3
ac7eb5e8-4730-420a-822c-08915c6a4ced/frame-1 … frame-3
60d802cf-5c3d-4af4-9bf0-9f1eb6be306f/frame-1 … frame-4
```
Removed with `packages/supabase/cleanup-orphaned-tutorial-files.sh batch2 --delete`.
