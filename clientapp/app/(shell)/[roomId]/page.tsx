"use client";

import { use, useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import Modal from "@/components/Modal";
import CodeInput from "@/components/CodeInput";
import BackButton from "@/components/BackButton";
import TurnstileWidget from "@/components/TurnstileWidget";
import {
  fetchRoom,
  fetchRoomTimer,
  joinRoom,
  removeMember,
  closeRoom,
  getCurrentUser,
  setLastRoomPin,
  generateId,
  verifyRoomAnswer,
  createInvite,
  updateRoomAuth,
} from "@/lib/room";
import { storeFile, loadFile, removeFile, removeFiles } from "@/lib/storage";
import { AUTH_METHODS, isVerified, markVerified } from "@/lib/auth";
import {
  uploadRoomFile,
  deleteRoomFile,
  formatBytes,
  fitsSizeLimit,
  isDangerousFile,
  FREE_ROOM_QUOTA_BYTES,
} from "@/lib/files";
import type { Room, Member, FileItem, CurrentUser, AuthMethod } from "@/lib/types";
import { useLang, type Messages } from "@/lib/i18n";

const EXPIRY_MS = 24 * 60 * 60 * 1000;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EXT_COLORS: Record<string, string> = {
  pdf: "bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400",
  doc: "bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
  docx: "bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
  xls: "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
  xlsx: "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
  ppt: "bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400",
  pptx: "bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400",
  zip: "bg-yellow-100 dark:bg-yellow-950 text-yellow-600 dark:text-yellow-400",
  rar: "bg-yellow-100 dark:bg-yellow-950 text-yellow-600 dark:text-yellow-400",
  mp4: "bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400",
  mp3: "bg-pink-100 dark:bg-pink-950 text-pink-600 dark:text-pink-400",
  png: "bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400",
  jpg: "bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400",
  jpeg: "bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400",
  gif: "bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400",
  svg: "bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400",
  ts: "bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400",
  tsx: "bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400",
  js: "bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400",
  json: "bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400",
};

function getExt(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function extColor(name: string) {
  return (
    EXT_COLORS[getExt(name)] ??
    "bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-300"
  );
}

const IMAGE_EXTS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "svg",
  "avif",
  "bmp",
]);

function isImageFile(file: Pick<FileItem, "name" | "type">) {
  return file.type?.startsWith("image/") || IMAGE_EXTS.has(getExt(file.name));
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function timeLeft(addedAt: number, t: Messages): string {
  const remaining = EXPIRY_MS - (Date.now() - addedAt);
  if (remaining <= 0) return t.room.expired;
  const h = Math.floor(remaining / 3_600_000);
  const m = Math.floor((remaining % 3_600_000) / 60_000);
  return h > 0 ? t.room.timeLeftHM(h, m) : t.room.timeLeftM(m);
}

/** h:mm:ss digital countdown for the room-expiry badge, e.g. "24:00:00" */
function formatRoomCountdown(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => n.toString().padStart(2, "0")).join(":");
}

// ─── Avatar colors ────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  "bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400",
  "bg-pink-100 dark:bg-pink-950 text-pink-600 dark:text-pink-400",
  "bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400",
  "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400",
  "bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400",
  "bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400",
];

function avatarColor(id: string) {
  const n = id.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[n];
}

// ─── File Card ────────────────────────────────────────────────────────────────

function FileCard({
  file,
  canRemove,
  onRemove,
  onDownload,
}: {
  file: FileItem;
  canRemove: boolean;
  onRemove: () => void;
  onDownload: () => void;
}) {
  const { t } = useLang();
  const ext = getExt(file.name) || "?";
  const color = extColor(file.name);
  const expiring = Date.now() - file.addedAt > EXPIRY_MS * 0.9;
  const onCloud = file.storage === "blob" && !!file.url;
  const isImage = isImageFile(file);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    onCloud ? file.url! : null,
  );

  useEffect(() => {
    if (!isImage || onCloud) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    loadFile(file.id).then((data) => {
      if (cancelled || !data) return;
      objectUrl = URL.createObjectURL(new Blob([data], { type: file.type }));
      setPreviewUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id, file.type, isImage, onCloud]);

  return (
    <div
      className={`group relative flex flex-col gap-3 rounded-2xl bg-white dark:bg-stone-900 overflow-hidden transition hover:shadow-md ${expiring ? "ring-2 ring-amber-300 dark:ring-amber-700" : "shadow-sm"}`}
    >
      {isImage && previewUrl ? (
        <div className="relative w-full h-36 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={file.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
          <span
            className={`absolute top-2 right-2 text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
              onCloud
                ? "bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400"
                : "bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-300"
            }`}
          >
            {onCloud ? `☁️ ${t.storage.cloud}` : `💾 ${t.storage.local}`}
          </span>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2 px-4 pt-4">
          <div
            className={`flex items-center justify-center w-12 h-12 rounded-xl text-sm font-bold uppercase tracking-wide ${color}`}
          >
            {ext.slice(0, 4)}
          </div>
          <span
            className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
              onCloud
                ? "bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400"
                : "bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-300"
            }`}
          >
            {onCloud ? `☁️ ${t.storage.cloud}` : `💾 ${t.storage.local}`}
          </span>
        </div>
      )}

      <div className="flex-1 min-w-0 px-4">
        <p
          className="text-sm font-medium text-stone-800 dark:text-stone-100 truncate"
          title={file.name}
        >
          {file.name}
        </p>
        <p className="text-xs text-stone-800 dark:text-stone-300 mt-0.5">
          {formatSize(file.size)}
        </p>
        <p
          className={`text-xs mt-0.5 ${expiring ? "text-amber-500 dark:text-amber-400 font-medium" : "text-stone-800 dark:text-stone-300"}`}
        >
          {timeLeft(file.addedAt, t)}
        </p>
      </div>

      <div className="flex gap-1.5 px-4 pb-4 opacity-0 group-hover:opacity-100 transition">
        <button
          onClick={onDownload}
          className="flex-1 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          {t.room.download}
        </button>

        {canRemove && (
          <button
            onClick={onRemove}
            className="p-1.5 rounded-lg text-stone-800 dark:text-stone-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            title={t.room.deleteFile}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="13"
              height="13"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Auth Gate ────────────────────────────────────────────────────────────────

function AuthGate({
  room,
  onUnlocked,
  onTurnstileToken,
}: {
  room: Room;
  onUnlocked: () => void;
  onTurnstileToken: (token: string) => void;
}) {
  const { t } = useLang();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const auth = room.auth!;
  const def =
    AUTH_METHODS.find((m) => m.value === auth.method) ?? AUTH_METHODS[0];
  const text = t.auth.methods[auth.method];
  const prompt =
    auth.method === "custom" && auth.question ? auth.question : text.prompt;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    const ok = await verifyRoomAnswer(room.pin, input);
    setChecking(false);
    if (!ok) {
      setError(t.auth.wrongAnswer);
      return;
    }
    markVerified(room.pin);
    onUnlocked();
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 dark:bg-stone-950 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 p-8 space-y-6">
          <BackButton label={t.common.backHome} />

          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">
              {t.auth.gateTitle}
            </h1>
            <p className="text-sm text-stone-800 dark:text-stone-300 font-light">
              {t.auth.gateSubtitle(room.pin)}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-stone-800 dark:text-stone-300">
                <span>{def.icon}</span> {prompt}
              </label>

              {def.inputType === "code" ? (
                <CodeInput
                  value={input}
                  onChange={(v) => {
                    setInput(v);
                    setError("");
                  }}
                  autoFocus
                />
              ) : (
                <input
                  type={def.inputType}
                  autoFocus
                  autoComplete="off"
                  placeholder={text.placeholder}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setError("");
                  }}
                  className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-4 py-3 text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition"
                />
              )}

              {error && <p className="text-xs text-rose-500">{error}</p>}
            </div>

            <div className="flex justify-center">
              <TurnstileWidget onVerify={onTurnstileToken} />
            </div>

            <button
              type="submit"
              disabled={checking}
              className="w-full h-12 rounded-xl bg-indigo-500 text-sm font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 active:scale-95 disabled:opacity-60 transition-all"
            >
              {t.auth.gateSubmit}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function RoomSkeleton() {
  return (
    <div className="flex flex-col min-h-screen bg-stone-50 dark:bg-stone-950 animate-pulse">
      <header className="sticky top-0 z-10 flex items-center gap-3 px-4 md:px-6 h-14 bg-white/90 dark:bg-stone-900/90 backdrop-blur-sm border-b border-stone-100/80 dark:border-stone-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="h-8 w-24 rounded-xl bg-stone-100 dark:bg-stone-800" />
        <div className="flex-1" />
        <div className="h-8 w-20 rounded-xl bg-stone-100 dark:bg-stone-800" />
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden md:flex flex-col w-52 shrink-0 bg-white dark:bg-stone-900 border-r border-stone-100 dark:border-stone-800 p-4 gap-4">
          <div className="h-3 w-20 rounded bg-stone-100 dark:bg-stone-800" />
          <ul className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 shrink-0" />
                <span className="h-3 w-24 rounded bg-stone-100 dark:bg-stone-800" />
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex-1 flex flex-col overflow-y-auto p-4 md:p-6 gap-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-4 w-24 rounded bg-stone-100 dark:bg-stone-800" />
              <div className="h-3 w-36 rounded bg-stone-100 dark:bg-stone-800" />
            </div>
            <div className="h-10 w-28 rounded-xl bg-stone-100 dark:bg-stone-800" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col gap-3 rounded-2xl bg-white dark:bg-stone-900 p-4 shadow-sm"
              >
                <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800" />
                <div className="space-y-1.5">
                  <div className="h-3 w-full rounded bg-stone-100 dark:bg-stone-800" />
                  <div className="h-2.5 w-2/3 rounded bg-stone-100 dark:bg-stone-800" />
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

// ─── Main Room Page ───────────────────────────────────────────────────────────

export default function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = use(params);
  const { t } = useLang();
  const router = useRouter();

  const [room, setRoom] = useState<Room | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [locked, setLocked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [activeInvite, setActiveInvite] = useState<{
    url: string;
    expiresAt: number;
  } | null>(null);
  const [inviteNow, setInviteNow] = useState(() => Date.now());
  const [roomNow, setRoomNow] = useState(() => Date.now());
  const clockOffsetRef = useRef(0); // serverNow - Date.now(), refreshed by the timer sync
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [kickTarget, setKickTarget] = useState<Member | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lockEditing, setLockEditing] = useState(false);
  const [lockMethod, setLockMethod] = useState<AuthMethod | "none">("none");
  const [lockAnswer, setLockAnswer] = useState("");
  const [lockQuestion, setLockQuestion] = useState("");
  const [lockSaving, setLockSaving] = useState(false);
  const [lockError, setLockError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [dangerousFiles, setDangerousFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadIndex, setUploadIndex] = useState(0);
  const [uploadTotal, setUploadTotal] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const turnstileTokenRef = useRef("");

  // Waits for the background Turnstile widget mounted alongside the loading
  // skeleton to produce a token, so the silent auto-join below (deep link /
  // returning device) hits the same server-verified gate as the /join form.
  async function waitForTurnstileToken(timeoutMs = 8000): Promise<string> {
    const start = Date.now();
    while (!turnstileTokenRef.current && Date.now() - start < timeoutMs) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return turnstileTokenRef.current;
  }

  const loadRoom = useCallback(async () => {
    const user = getCurrentUser();
    const r = await fetchRoom(roomId, user?.id);

    if (!r) {
      if (user?.lastRoomPin === roomId) setLastRoomPin(null);
      setNotFound(true);
      return;
    }
    if (!user) {
      router.replace(`/join?pin=${roomId}`);
      return;
    }

    setLastRoomPin(r.pin);

    // Locked room: don't join membership until the challenge is passed
    if (r.auth && r.hostId !== user.id && !isVerified(r.pin)) {
      setRoom(r);
      setCurrentUser(user);
      setLocked(true);
      return;
    }

    const inRoom = r.members.some((m) => m.id === user.id);
    if (!inRoom) {
      const turnstileToken = await waitForTurnstileToken();
      if (turnstileToken) {
        try {
          await joinRoom(r.pin, { id: user.id, name: user.name, turnstileToken });
          r.members = [
            ...r.members,
            { id: user.id, name: user.name, isHost: false },
          ];
        } catch {
          // join failed server-side (e.g. captcha rejected) — room still
          // renders, membership just won't show until a retry succeeds.
        }
      }
    }

    // Purge expired files (cloud objects included)
    const now = Date.now();
    const expired = r.files.filter((f) => now - f.addedAt > EXPIRY_MS);
    if (expired.length > 0) {
      await Promise.all(
        expired.map((f) =>
          f.storage === "blob"
            ? deleteRoomFile(r.pin, f.id, user.id)
            : removeFile(f.id),
        ),
      );
      r.files = r.files.filter((f) => now - f.addedAt <= EXPIRY_MS);
    }

    setRoom(r);
    setCurrentUser(user);
    setLocked(false);
  }, [roomId, router]);

  useEffect(() => {
    loadRoom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  function refresh() {
    loadRoom();
  }

  const isHost = room?.hostId === currentUser?.id;

  function openLockEdit() {
    setLockMethod(room?.auth?.method ?? "none");
    setLockQuestion(room?.auth?.question ?? "");
    setLockAnswer(room?.auth?.method !== "password" ? room?.auth?.answer ?? "" : "");
    setLockError("");
    setLockEditing(true);
  }

  function pickLockMethod(value: AuthMethod | "none") {
    setLockMethod(value);
    setLockAnswer("");
    setLockQuestion("");
    setLockError("");
  }

  async function saveLockSettings() {
    if (!room || !currentUser) return;

    let trimmedAnswer = "";
    const selectedMethod = lockMethod === "none" ? null : lockMethod;
    if (selectedMethod) {
      trimmedAnswer = lockAnswer.trim();
      if (!trimmedAnswer) { setLockError(t.auth.answerMissing); return; }
      if (selectedMethod === "code6" && !/^\d{6}$/.test(trimmedAnswer)) {
        setLockError(t.auth.code6Invalid); return;
      }
      if (selectedMethod === "custom" && !lockQuestion.trim()) {
        setLockError(t.auth.questionMissing); return;
      }
    }

    setLockSaving(true);
    setLockError("");
    try {
      await updateRoomAuth(room.pin, {
        hostId: currentUser.id,
        authMethod: selectedMethod,
        authQuestion: selectedMethod === "custom" ? lockQuestion.trim() : undefined,
        authAnswer: selectedMethod ? trimmedAnswer : undefined,
      });
      setLockEditing(false);
      refresh();
    } catch {
      setLockError(t.auth.settingsUpdateError);
    } finally {
      setLockSaving(false);
    }
  }

  async function confirmLeave() {
    if (!room || !currentUser) return;
    if (isHost) {
      await removeFiles(
        room.files.filter((f) => f.storage !== "blob").map((f) => f.id),
      );
      await closeRoom(room.pin); // deletes cloud objects + DB rows server-side
    } else {
      await removeMember(room.pin, currentUser.id);
    }
    setLastRoomPin(null);
    router.push("/");
  }

  async function confirmKick() {
    if (!room || !kickTarget) return;
    await removeMember(room.pin, kickTarget.id);
    const updated = {
      ...room,
      members: room.members.filter((m) => m.id !== kickTarget.id),
    };
    setRoom(updated);
    setKickTarget(null);
  }

  async function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (!room || !currentUser) return;
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;

    const dangerous = picked.filter((f) => isDangerousFile(f.name));
    const safe = picked.filter((f) => !isDangerousFile(f.name));

    if (dangerous.length) setDangerousFiles((prev) => [...prev, ...dangerous]);
    if (safe.length) await processFiles(safe);
  }

  async function confirmDangerousUpload() {
    const files = dangerousFiles;
    setDangerousFiles([]);
    await processFiles(files);
  }

  async function processFiles(picked: File[]) {
    if (!room || !currentUser || !picked.length) return;

    setUploading(true);
    setNotice("");
    setUploadTotal(picked.length);
    const newFiles: FileItem[] = [];
    let sizeAdded = 0;
    let fellBack: "" | "full" | "failed" = "";
    let available = FREE_ROOM_QUOTA_BYTES - room.sizeUsed;

    for (let i = 0; i < picked.length; i++) {
      const f = picked[i];
      const relPath = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
      const base = {
        id: generateId(),
        name: relPath || f.name,
        type: f.type || "application/octet-stream",
        size: f.size,
        addedAt: Date.now(),
        addedBy: currentUser.name,
      };

      setUploadIndex(i);
      setUploadFileName(base.name);
      setUploadProgress(0);

      if (!fitsSizeLimit(f.size) || f.size > available) {
        fellBack = "full";
      } else {
        try {
          const uploaded = await uploadRoomFile(
            room.pin,
            base.id,
            f,
            currentUser.name,
            currentUser.id,
            setUploadProgress,
          );
          available -= f.size;
          sizeAdded += f.size;
          newFiles.push({ ...base, storage: "blob", url: uploaded.url });
          continue;
        } catch {
          fellBack = "failed";
        }
      }

      // Fallback: keep the file on this device so the user never loses it
      try {
        await storeFile(base.id, await f.arrayBuffer());
        newFiles.push({ ...base, storage: "local" });
      } catch {
        alert(t.storage.localSaveFailed(f.name));
      }
    }

    if (fellBack === "full") setNotice(t.storage.cloudFullFallback);
    if (fellBack === "failed") setNotice(t.storage.uploadFailedFallback);

    setRoom({
      ...room,
      files: [...room.files, ...newFiles],
      sizeUsed: room.sizeUsed + sizeAdded,
    });
    setUploading(false);
  }

  async function handleDownload(file: FileItem) {
    if (file.storage === "blob" && file.url) {
      // Signed URL already forces a download with the correct file name
      // (including non-Latin scripts) via Supabase's `download` option.
      const a = document.createElement("a");
      a.href = file.url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    const data = await loadFile(file.id);
    if (!data) {
      alert(t.room.fileMissing);
      return;
    }
    const blob = new Blob([data], { type: file.type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleRemoveFile(fileId: string) {
    if (!room || !currentUser) return;
    const file = room.files.find((f) => f.id === fileId);
    if (!file) return;
    if (file.storage === "blob") {
      await deleteRoomFile(room.pin, fileId, currentUser.id);
    } else {
      await removeFile(fileId);
    }
    setRoom({
      ...room,
      files: room.files.filter((f) => f.id !== fileId),
      sizeUsed:
        file.storage === "blob"
          ? Math.max(0, room.sizeUsed - file.size)
          : room.sizeUsed,
    });
  }

  function copyPin() {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  // Reuses the current invite link while it still has >5s left instead of
  // minting a fresh DB row on every click.
  async function ensureInvite(): Promise<{
    url: string;
    expiresAt: number;
  } | null> {
    if (activeInvite && activeInvite.expiresAt - Date.now() > 5000) {
      return activeInvite;
    }
    if (!currentUser) return null;
    try {
      const invite = await createInvite(roomId, currentUser.id);
      const next = {
        url: `${window.location.origin}/join?invite=${invite.token}`,
        expiresAt: invite.expiresAt,
      };
      setActiveInvite(next);
      return next;
    } catch {
      setNotice(t.room.inviteLinkFailed);
      return null;
    }
  }

  async function copyInviteLink() {
    const invite = await ensureInvite();
    if (!invite) return;
    navigator.clipboard.writeText(invite.url).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  }

  async function openQr() {
    const invite = await ensureInvite();
    if (!invite) return;
    const dataUrl = await QRCode.toDataURL(invite.url, {
      width: 240,
      margin: 1,
    });
    setQrDataUrl(dataUrl);
    setQrUrl(invite.url);
    setQrOpen(true);
  }

  // Tick the countdown shown next to the invite link/QR while a link is active.
  useEffect(() => {
    if (!activeInvite) return;
    const id = setInterval(() => setInviteNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeInvite]);

  const inviteSecondsLeft = activeInvite
    ? Math.max(0, Math.floor((activeInvite.expiresAt - inviteNow) / 1000))
    : 0;

  useEffect(() => {
    if (activeInvite && inviteSecondsLeft === 0) setActiveInvite(null);
  }, [activeInvite, inviteSecondsLeft]);

  function formatInviteCountdown(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  // Tick the room-expiry badge every second.
  useEffect(() => {
    if (!room) return;
    const id = setInterval(() => setRoomNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [room?.pin]);

  // Resync against the server periodically — cheap endpoint (no members/files)
  // so the badge stays correct even if the room's expiry gets extended, and
  // corrects for local clock drift via the offset.
  useEffect(() => {
    if (!room) return;
    let cancelled = false;
    async function sync() {
      const timer = await fetchRoomTimer(room!.pin);
      if (!timer || cancelled) return;
      clockOffsetRef.current = timer.serverNow - Date.now();
      setRoom((prev) =>
        prev && prev.expiresAt !== timer.expiresAt
          ? { ...prev, expiresAt: timer.expiresAt }
          : prev,
      );
    }
    sync();
    const id = setInterval(sync, 30_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [room?.pin]);

  const roomSecondsLeft = room
    ? Math.max(0, Math.floor((room.expiresAt - (roomNow + clockOffsetRef.current)) / 1000))
    : 0;

  async function handleUnlocked() {
    const user = getCurrentUser();
    if (room && user) {
      const turnstileToken = await waitForTurnstileToken();
      if (turnstileToken) {
        try {
          await joinRoom(room.pin, { id: user.id, name: user.name, turnstileToken });
        } catch {
          // join failed server-side — locked view already recorded the
          // correct answer, so just proceed; loadRoom's own auto-join retries it.
        }
      }
    }
    setLocked(false);
    loadRoom();
  }

  if (notFound) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 dark:bg-stone-950 gap-4">
        <p className="text-stone-800 dark:text-stone-300">{t.room.notFound}</p>
        <Link
          href="/"
          className="text-sm text-indigo-500 dark:text-indigo-400 hover:underline"
        >
          {t.common.backHome}
        </Link>
      </div>
    );
  }

  if (!room || !currentUser) {
    return (
      <>
        <div className="fixed bottom-2 right-2 z-50">
          <TurnstileWidget onVerify={(t) => (turnstileTokenRef.current = t)} />
        </div>
        <RoomSkeleton />
      </>
    );
  }

  if (locked && room.auth) {
    return (
      <AuthGate
        room={room}
        onUnlocked={handleUnlocked}
        onTurnstileToken={(t) => (turnstileTokenRef.current = t)}
      />
    );
  }

  const usedPct = Math.min(100, (room.sizeUsed / FREE_ROOM_QUOTA_BYTES) * 100);

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 dark:bg-stone-950">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 flex items-center gap-3 px-4 md:px-6 h-14 bg-white/90 dark:bg-stone-900/90 backdrop-blur-sm border-b border-stone-100/80 dark:border-stone-800/80 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {/* Room name */}
          <span className="hidden sm:inline text-sm font-semibold text-stone-800 dark:text-stone-100 truncate max-w-40 shrink-0">
            {room.name}
          </span>

          {/* PIN badge */}
          <button
            onClick={copyPin}
            className="flex items-center gap-1.5 h-9 rounded-full px-3 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            title={t.room.copyPin}
          >
            <span className="font-mono font-bold text-stone-900 dark:text-white tracking-widest text-base">
              {roomId}
            </span>
            {copied ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
                className="text-emerald-500"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                className="text-indigo-300 dark:text-indigo-600"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"
                />
              </svg>
            )}
          </button>

          {isHost && (
            <span className="flex items-center h-7 text-xs font-medium bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 px-2.5 rounded-full hidden sm:inline-flex">
              {t.room.host}
            </span>
          )}

          {/* Invite link + QR (host-only: minting a link requires host auth server-side) */}
          {isHost && (
            <>
            <button
              onClick={copyInviteLink}
              className="flex items-center gap-1.5 h-7 rounded-full px-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
              title={t.room.copyInviteLink}
            >
              {linkCopied ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="13"
                  height="13"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  className="text-emerald-500"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="13"
                  height="13"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="text-stone-800 dark:text-stone-300"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.828 10.172a4 4 0 010 5.656l-3 3a4 4 0 01-5.656-5.656l1.5-1.5M10.172 13.828a4 4 0 010-5.656l3-3a4 4 0 015.656 5.656l-1.5 1.5"
                  />
                </svg>
              )}
              <span className="hidden sm:inline text-xs font-medium text-stone-800 dark:text-stone-300">
                {linkCopied ? t.room.inviteLinkCopied : t.room.copyInviteLink}
              </span>
            </button>

            <span className="text-stone-300 dark:text-stone-600 select-none">|</span>

            <button
              onClick={openQr}
              className="flex items-center gap-1.5 h-7 rounded-full px-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors shrink-0"
              title={t.room.showQr}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                className="text-stone-800 dark:text-stone-300"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 4h2m4-4h-6v6h2m4 0h-2m2-6v2"
                />
              </svg>
              <span className="hidden sm:inline text-xs font-medium text-stone-800 dark:text-stone-300">
                {t.room.showQr}
              </span>
            </button>
            </>
          )}

          {/* Generated invite link + expiry countdown — reappears after Copy/QR mints one */}
          {isHost && activeInvite && inviteSecondsLeft > 0 && (
            <button
              onClick={copyInviteLink}
              title={activeInvite.url}
              className="flex items-center gap-1.5 h-7 max-w-[160px] sm:max-w-[260px] rounded-full px-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                className="text-stone-800 dark:text-stone-300 shrink-0"
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 7v5l3 3"
                />
              </svg>
              <span className="truncate font-mono text-xs text-stone-800 dark:text-stone-300">
                {activeInvite.url.replace(/^https?:\/\//, "")}
              </span>
              <span className="shrink-0 font-mono text-[10px] font-semibold text-indigo-500 dark:text-indigo-400">
                {formatInviteCountdown(inviteSecondsLeft)}
              </span>
            </button>
          )}

          <span
            className="flex items-center gap-1 h-7 text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-300 px-2.5 rounded-full hidden sm:inline-flex"
            title={t.room.roomExpiresIn}
          >
            ⏱️ {roomSecondsLeft > 0 ? formatRoomCountdown(roomSecondsLeft) : t.room.expired}
          </span>

          {isHost && (
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1 h-7 rounded-full px-2.5 bg-stone-100 dark:bg-stone-800 text-xs font-medium text-stone-800 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
              title={t.auth.settingsBtn}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span className="hidden sm:inline">{t.auth.settingsBtn}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* <span className="text-sm text-stone-800 dark:text-stone-300 hidden sm:block truncate max-w-28">
            {currentUser.name}
          </span> */}
          <button
            onClick={() => setLeaveOpen(true)}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="15"
              height="15"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
              />
            </svg>
            <span className="hidden sm:inline">{t.room.leave}</span>
          </button>
        </div>
      </header>

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar – Members (desktop) */}
        <aside className="hidden md:flex flex-col w-52 shrink-0 bg-white dark:bg-stone-900 border-r border-stone-100 dark:border-stone-800 p-4 gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-800 dark:text-stone-300">
              {t.room.members} ({room.members.length})
            </span>
            <button
              onClick={refresh}
              className="text-stone-800 dark:text-stone-300 hover:text-stone-950 dark:hover:text-stone-100 transition-colors"
              title={t.room.refresh}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>

          <ul className="space-y-1">
            {room.members.map((member) => (
              <li
                key={member.id}
                className="group flex items-center justify-between gap-2 rounded-xl px-2 py-2 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center uppercase shrink-0 ${avatarColor(member.id)}`}
                  >
                    {member.name[0]}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-800 dark:text-stone-200 truncate">
                      {member.name}
                    </p>
                    {member.id === currentUser.id && (
                      <p className="text-[12px] text-stone-800 dark:text-stone-300">
                        {t.common.you}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {member.isHost && (
                    <span className="text-amber-400" title={t.room.host}>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="11"
                        height="11"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    </span>
                  )}
                  {isHost && member.id !== currentUser.id && (
                    <button
                      onClick={() => setKickTarget(member)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-stone-800 dark:text-stone-300 hover:text-rose-500 transition"
                      title={t.room.kick}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="13"
                        height="13"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13 7l5 5m0 0l-5 5m5-5H6"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </aside>

        {/* Main – File Grid */}
        <main className="flex-1 flex flex-col overflow-y-auto p-4 md:p-6 gap-5">
          {/* Mobile members bar */}
          <div className="flex md:hidden gap-2 overflow-x-auto pb-1">
            {room.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-1.5 shrink-0 rounded-full bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 shadow-sm px-3 py-1.5"
              >
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center uppercase ${avatarColor(member.id)}`}
                >
                  {member.name[0]}
                </span>
                <span className="text-xs text-stone-800 dark:text-stone-300 font-medium">
                  {member.name}
                  {member.id === currentUser.id && (
                    <span className="text-stone-800 dark:text-stone-300 ml-0.5">
                      ({t.common.you})
                    </span>
                  )}
                </span>
                {isHost && member.id !== currentUser.id && (
                  <button
                    onClick={() => setKickTarget(member)}
                    className="text-stone-800 dark:text-stone-300 hover:text-rose-500 transition ml-0.5"
                    title={t.room.kick}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="11"
                      height="11"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Files header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                {t.room.filesTitle}
                <span className="text-xs font-normal text-stone-800 dark:text-stone-300">
                  {t.room.filesCount(room.files.length)}
                </span>
                <button
                  onClick={refresh}
                  className="text-stone-800 dark:text-stone-300 hover:text-stone-950 dark:hover:text-stone-100 transition-colors"
                  title={t.room.refresh}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                </button>
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => folderInputRef.current?.click()}
                disabled={uploading}
                title={t.room.addFolder}
                className="flex items-center gap-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 active:scale-95 disabled:opacity-60 px-3 py-2.5 text-sm font-semibold text-stone-700 dark:text-stone-200 shadow-sm transition-all"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 7a2 2 0 012-2h4l2 2h6a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
                  />
                </svg>
                <span className="hidden sm:inline">{t.room.addFolder}</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:scale-95 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 transition-all"
              >
                {uploading ? (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      className="animate-spin"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    {t.room.uploading}
                  </>
                ) : (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                    {t.room.addFile}
                  </>
                )}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileInput}
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileInput}
              {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
            />
          </div>

          {/* Cloud usage bar */}
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 shadow-sm px-4 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-800 dark:text-stone-300">
                ☁️{" "}
                {t.storage.usage(
                  formatBytes(room.sizeUsed),
                  formatBytes(FREE_ROOM_QUOTA_BYTES),
                )}
              </span>
              <span
                className={`text-xs font-semibold ${usedPct > 90 ? "text-rose-500" : usedPct > 70 ? "text-amber-500" : "text-emerald-500"}`}
              >
                {usedPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${usedPct > 90 ? "bg-rose-500" : usedPct > 70 ? "bg-amber-400" : "bg-emerald-400"}`}
                style={{
                  width: `${Math.max(usedPct, room.sizeUsed > 0 ? 1 : 0)}%`,
                }}
              />
            </div>
          </div>

          {/* Fallback / quota notice */}
          {notice && (
            <div className="flex items-start justify-between gap-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3">
              <p className="text-xs text-amber-700 dark:text-amber-300">
                ⚠️ {notice}
              </p>
              <button
                onClick={() => setNotice("")}
                className="text-amber-400 hover:text-amber-600 text-xs shrink-0"
                title={t.common.close}
              >
                ✕
              </button>
            </div>
          )}

          {/* Grid */}
          {room.files.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-stone-200 dark:border-stone-700 min-h-56 cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/30 transition-all"
            >
              <div className="w-14 h-14 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-2xl">
                📂
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-stone-800 dark:text-stone-300">
                  {t.room.emptyTap}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {room.files.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  canRemove={isHost || file.addedBy === currentUser.name}
                  onRemove={() => handleRemoveFile(file.id)}
                  onDownload={() => handleDownload(file)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── Settings Modal (host only) ────────────────────────────────────── */}
      {isHost && (
        <Modal
          open={settingsOpen}
          onClose={() => { setSettingsOpen(false); setLockEditing(false); }}
          title={t.auth.settingsTitle}
        >
          {lockEditing ? (
            <div className="space-y-5 mb-6">
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  aria-pressed={lockMethod === "none"}
                  onClick={() => pickLockMethod("none")}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 text-center transition-all ${lockMethod === "none"
                    ? "border-indigo-500 bg-indigo-500 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 scale-[1.03]"
                    : "border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-stone-50 dark:hover:bg-stone-800"}`}
                >
                  <span className="text-lg">🔓</span>
                  <span className="text-[11px] font-medium leading-tight">{t.auth.noLock}</span>
                </button>
                {AUTH_METHODS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={lockMethod === m.value}
                    onClick={() => pickLockMethod(m.value)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 text-center transition-all ${lockMethod === m.value
                      ? "border-indigo-500 bg-indigo-500 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 scale-[1.03]"
                      : "border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-stone-50 dark:hover:bg-stone-800"}`}
                  >
                    <span className="text-lg">{m.icon}</span>
                    <span className="text-[11px] font-medium leading-tight">{t.auth.methods[m.value].label}</span>
                  </button>
                ))}
              </div>

              {lockMethod !== "none" && (() => {
                const selected = AUTH_METHODS.find((m) => m.value === lockMethod)!;
                const selectedText = t.auth.methods[selected.value];
                return (
                  <div className="space-y-2 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 p-4">
                    <p className="text-xs text-stone-400 dark:text-stone-500">{selectedText.hint}</p>

                    {selected.value === "custom" && (
                      <input
                        type="text"
                        placeholder={t.auth.questionPlaceholder}
                        value={lockQuestion}
                        onChange={(e) => { setLockQuestion(e.target.value); setLockError(""); }}
                        className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-4 py-3 text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition"
                      />
                    )}

                    {selected.inputType === "code" ? (
                      <div className="flex flex-col items-center gap-3">
                        <CodeInput
                          value={lockAnswer}
                          onChange={(v) => { setLockAnswer(v); setLockError(""); }}
                        />
                      </div>
                    ) : (
                      <input
                        type={selected.inputType}
                        placeholder={selectedText.placeholder}
                        value={lockAnswer}
                        onChange={(e) => { setLockAnswer(e.target.value); setLockError(""); }}
                        className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-4 py-3 text-sm text-stone-800 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition"
                      />
                    )}

                    {selected.value === "password" && (
                      <p className="text-xs text-amber-500 dark:text-amber-400">
                        ⚠️ {t.auth.passwordRememberHint}
                      </p>
                    )}
                  </div>
                );
              })()}

              {lockError && <p className="text-xs text-rose-500">{lockError}</p>}

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setLockEditing(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-stone-800 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  {t.auth.settingsCancel}
                </button>
                <button
                  onClick={saveLockSettings}
                  disabled={lockSaving}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 transition-colors"
                >
                  {lockSaving ? t.auth.settingsSaving : t.auth.settingsSave}
                </button>
              </div>
            </div>
          ) : (
            <>
              {room.auth ? (
                <div className="space-y-4 mb-6">
                  <div className="space-y-1">
                    <p className="text-xs uppercase text-stone-800 dark:text-stone-300">
                      {t.auth.settingsLockMethod}
                    </p>
                    <p className="flex items-center gap-2 text-sm text-stone-800 dark:text-stone-200">
                      <span>
                        {
                          (
                            AUTH_METHODS.find(
                              (m) => m.value === room.auth!.method,
                            ) ?? AUTH_METHODS[0]
                          ).icon
                        }
                      </span>
                      {t.auth.methods[room.auth.method].label}
                    </p>
                  </div>

                  {room.auth.method === "custom" && room.auth.question && (
                    <div className="space-y-1">
                      <p className="text-xs uppercase text-stone-800 dark:text-stone-300">
                        {t.auth.settingsQuestion}
                      </p>
                      <p className="text-sm text-stone-800 dark:text-stone-200">
                        {room.auth.question}
                      </p>
                    </div>
                  )}

                  {room.auth.method === "password" ? (
                    <p className="text-xs text-amber-500 dark:text-amber-400">
                      ⚠️ {t.auth.settingsPasswordHidden}
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-xs uppercase text-stone-800 dark:text-stone-300">
                        {t.auth.settingsAnswer}
                      </p>
                      <p className="text-sm font-mono text-stone-800 dark:text-stone-200 break-words">
                        {room.auth.answer}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-stone-800 dark:text-stone-300 mb-6">
                  {t.auth.settingsNoLock}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-stone-800 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  {t.common.close}
                </button>
                <button
                  onClick={openLockEdit}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-500 hover:bg-indigo-600 transition-colors"
                >
                  {t.auth.settingsEdit}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}

      {/* ── QR Modal ───────────────────────────────────────────────────────── */}
      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title={t.room.qrTitle}
      >
        <div className="flex flex-col items-center gap-4">
          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={t.room.qrTitle}
              className="w-56 h-56 rounded-2xl"
            />
          )}
          {qrUrl && (
            <button
              onClick={() =>
                navigator.clipboard.writeText(qrUrl).then(() => {
                  setLinkCopied(true);
                  setTimeout(() => setLinkCopied(false), 2000);
                })
              }
              className="w-full truncate rounded-lg bg-stone-50 dark:bg-stone-800 px-3 py-2 text-center text-xs font-mono text-stone-800 dark:text-stone-300 hover:text-stone-950 dark:hover:text-stone-100 transition-colors"
              title={qrUrl}
            >
              {qrUrl}
            </button>
          )}
          {activeInvite && inviteSecondsLeft > 0 && (
            <p className="text-[11px] font-medium text-stone-800 dark:text-stone-300">
              ⏱️ {formatInviteCountdown(inviteSecondsLeft)}
            </p>
          )}
          <p className="text-sm text-center text-stone-800 dark:text-stone-300">
            {t.room.qrSubtitle}
          </p>
        </div>
      </Modal>

      {/* ── Leave Modal ────────────────────────────────────────────────────── */}
      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title={isHost ? t.room.leaveTitleHost : t.room.leaveTitleGuest}
      >
        <p className="text-sm text-stone-800 dark:text-stone-300 mb-6">
          {isHost ? t.room.leaveBodyHost : t.room.leaveBodyGuest(roomId)}
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => setLeaveOpen(false)}
            className="px-4 py-2 rounded-xl text-sm font-medium text-stone-800 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {t.common.cancel}
          </button>
          <button
            onClick={confirmLeave}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors"
          >
            {isHost ? t.room.closeRoom : t.room.leaveConfirm}
          </button>
        </div>
      </Modal>

      {/* ── Kick Modal ─────────────────────────────────────────────────────── */}
      <Modal
        open={!!kickTarget}
        onClose={() => setKickTarget(null)}
        title={t.room.kickTitle}
      >
        <p className="text-sm text-stone-800 dark:text-stone-300 mb-6">
          {t.room.kickBodyPre}
          <strong className="text-stone-800 dark:text-stone-100">
            {kickTarget?.name}
          </strong>
          {t.room.kickBodyPost}
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => setKickTarget(null)}
            className="px-4 py-2 rounded-xl text-sm font-medium text-stone-800 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {t.common.cancel}
          </button>
          <button
            onClick={confirmKick}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors"
          >
            {t.room.kick}
          </button>
        </div>
      </Modal>

      {/* ── Upload Progress Modal ─────────────────────────────────────────── */}
      <Modal open={uploading} onClose={() => {}} title={t.room.uploadingTitle}>
        <p className="text-sm text-stone-800 dark:text-stone-300 mb-1 break-all">
          {uploadFileName}
        </p>
        <p className="text-xs text-stone-800 dark:text-stone-300 mb-3">
          {t.room.uploadingCount(uploadIndex + 1, uploadTotal)}
        </p>
        <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-500 transition-[width] duration-150 ease-out"
            style={{ width: `${Math.round(uploadProgress * 100)}%` }}
          />
        </div>
      </Modal>

      {/* ── Dangerous File Modal ──────────────────────────────────────────── */}
      <Modal
        open={dangerousFiles.length > 0}
        onClose={() => setDangerousFiles([])}
        title={t.room.dangerousFileTitle}
      >
        <p className="text-sm text-stone-800 dark:text-stone-300 mb-3">
          {t.room.dangerousFileBody}
        </p>
        <ul className="text-sm text-stone-800 dark:text-stone-100 font-medium mb-6 max-h-40 overflow-y-auto list-disc pl-5 space-y-1">
          {dangerousFiles.map((f, i) => (
            <li key={`${f.name}-${i}`} className="break-all">
              {f.name}
            </li>
          ))}
        </ul>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => setDangerousFiles([])}
            className="px-4 py-2 rounded-xl text-sm font-medium text-stone-800 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {t.room.dangerousFileSkip}
          </button>
          <button
            onClick={confirmDangerousUpload}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors"
          >
            {t.room.dangerousFileContinue}
          </button>
        </div>
      </Modal>
    </div>
  );
}
