/** Shared by client (pre-checks) and server (enforced) — keep in sync with docs/BUSINESS.md tiers. */
export const FILE_SIZE_LIMIT_BYTES = 50 * 1024 ** 2 // 50 MB, matches the Supabase bucket cap
export const FREE_ROOM_QUOTA_BYTES = 1 * 1024 ** 3   // 1 GB, free tier
export const STORAGE_BUCKET = 'room-files'
