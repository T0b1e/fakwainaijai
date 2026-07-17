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
5. The file going to be dismiss after a period of time.

---

## Features

| | |
|---|---|
| PIN-based rooms | No sign-up, no password, just a 6-digit code |
| Multi-member access | Share the PIN with anyone who needs the files |
| Auto-expiry | Free rooms self-destruct after a time/size limit (see [Business Model](#business-model)) |
| Host controls | Room creator can kick members and close the room |
| Works offline-first | Files are stored in the browser (IndexedDB) |

---

## Business Model

**fakwainaijai** is a freemium temporary-storage service. Every room is disposable by design — the tiers below just control *how much* and *how long*.

### Free tier

- Ad-supported via **Google AdSense** (no payment required)
- Placeholder limits — **not finalized**, will be tuned once we have real usage data from the database (file sizes, room lifetimes, abandonment rate, etc.):
  - `25 GB` storage per room
  - `2 hours` room lifetime
- When either limit is hit, the room does **not** auto-destroy — a modal notifies the user and offers to upgrade to paid

### Paid tier (planned, not yet implemented)

Paid rooms would raise or remove the free-tier limits — larger storage caps, longer (or no) expiry — and drop the ads. Actual tier pricing/quotas are still TBD pending usage data.

**Payment integration is not built yet.** This is a placeholder for future work. The plan is to let the user pick a method on the upgrade modal:
- [Stripe](https://stripe.com) for card payments
- PromptPay / Thai QR payment for local users
- Google AdSense remains the monetization path for the free tier regardless of what's chosen for paid

> Note: none of the paid-tier gating (limit checks, upgrade flow, payment provider) exists in the codebase yet — this section documents intent, not shipped behavior.
>
> Full plan — tiers, database spec, cost model, ROI scenarios, roadmap, risks: [docs/BUSINESS.md](docs/BUSINESS.md)

---

## Security

- Files are **hashed/encrypted** before leaving the client, so nothing readable ever transits through a middleman — the server (and anyone intercepting traffic) only ever sees ciphertext, not file contents
- Rooms are only accessible via the 6-digit PIN — no account, no persistent identity tied to uploaded files
- Room lock answers (`lib/auth.ts`): if the host picks **Password** as the lock method, the answer is SHA-256 hashed client-side before it's saved to the room, and verification compares hashes — so once a room is created, not even the host can look the password back up (the room settings panel tells them this and reminds them to remember it up front). Other lock methods (6-digit code, secret phrase, custom Q&A) are stored as plain text on purpose, since the host is meant to be able to reveal those to themselves later from room settings.

> Note: file hashing/encryption is a stated requirement, not yet implemented in the codebase. Room-lock password hashing (above) *is* implemented.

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
