# fakwainaijai · ฝากไว้ในใจ

> Temporary file storage — no account, no login, just a 6-digit PIN.

---

## The Problem

Every time you need to print a document at a shop, you end up doing one of these:

- Uploading to **Google Drive** and logging in on the shop's public computer
- Sending the file to yourself on **LINE/Messenger** and opening it there

Then you walk out and realise — **you forgot to log out**. Your personal account is now sitting open on a stranger's machine.

## The Solution

**fakwainaijai** gives you a throwaway room with a 6-digit PIN.

1. Upload your files from your phone or laptop
2. Walk into the shop, open the site, type the PIN
3. Download and print
4. Done — no account was ever touched on that computer

---

## Features

| | |
|---|---|
| PIN-based rooms | No sign-up, no password, just a 6-digit code |
| Multi-member access | Share the PIN with anyone who needs the files |
| 24-hour auto-expiry | Files disappear automatically after 24 hours |
| Host controls | Room creator can kick members and close the room |
| Works offline-first | Files are stored in the browser (IndexedDB) |

---

## Tech Stack

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**
- **Tailwind CSS v4**
- Storage: browser **IndexedDB** via a thin wrapper (`lib/storage.ts`)

---

## Getting Started

```bash
cd clientapp
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
clientapp/
├── app/
│   ├── page.tsx              # Landing page
│   ├── (shell)/
│   │   ├── create/page.tsx   # Create a new room
│   │   ├── join/page.tsx     # Join by PIN
│   │   └── [roomId]/page.tsx # Room view (files + members)
├── lib/
│   ├── room.ts               # Room state helpers (localStorage)
│   ├── storage.ts            # File storage helpers (IndexedDB)
│   └── types.ts              # Shared TypeScript types
└── components/
    └── Modal.tsx
```

---

## License

MIT
