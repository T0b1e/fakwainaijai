/** Shared by client (pre-checks) and server (enforced) — keep in sync with docs/BUSINESS.md tiers. */
export const FILE_SIZE_LIMIT_BYTES = 50 * 1024 ** 2 // 50 MB, matches the Supabase bucket cap
export const FREE_ROOM_QUOTA_BYTES = 1 * 1024 ** 3   // 1 GB, free tier
export const STORAGE_BUCKET = 'room-files'
/** Bucket is private — file URLs are signed and expire; regenerated on every room fetch. */
export const FILE_SIGNED_URL_TTL_SECONDS = 60 * 60 // 1h
