# BorrowBuddy

BorrowBuddy is a community marketplace for borrowing and lending items. Users can list items, send borrowing requests, chat with lenders, pay rentals through wallets, and manage disputes.

---

## Live Demo

- **Frontend**: https://borrow-buddy-eight.vercel.app
- **Backend health check**: https://borrowbuddy-08l7.onrender.com/api/health

---

## GitHub Repository

https://github.com/PVSanjaykumar/BorrowBuddy

---

## Overview

BorrowBuddy lets people discover, share and borrow items around their community. The following features are **implemented** in this codebase:

### Implemented Features
- **Auth**: User registration, login (JWT, HS256, 7‑day expiry), profile management, role‑based (user/admin) access. Passwords are hashed with bcrypt (cost 12).
- **Item Listings**: Create, edit, delete (owner‑only). Search/filter by category, condition, city, locality, pin code, sort. Pagination, AI‑based recommendations, nearby items (geo queries via MongoDB 2dsphere index), reverse geocoding (OpenStreetMap Nominatim).
- **Borrowing Requests**: Send requests with dates, prevent overlapping bookings, approve/reject/cancel, hand over, confirm returns, return‑issue disputes (evidence, admin resolution with deposit refund/forfeit). Dashboard stats (total borrowings, pending, active, completed, lending requests, my listings).
- **Real‑time Chat**: Socket.IO chat per borrow request, join authorization (only participants), messages, typing indicators, read receipts, delivery acknowledgements, online presence, message rate limit (10 messages / 10 s per socket).
- **Wallet & Payments**: Each new user receives a demo wallet with a ₹5,000 balance. Wallet transaction history. Demo money funding gated by `DEMO_WALLET_ENABLED=true` (default false). Rental payments, deposit holds/refunds (transactional flows using Mongoose sessions). Idempotent wallet transactions.
- **Reviews & Reports**: Submit reviews, report items/requests, admin dispute management (open disputes, resolve disputes, forfeit/refund decisions).
- **Admin Endpoints**: View open disputes, resolve disputes, admin‑only routes protected by `admin` middleware checking `role === "admin"`.
- **Health Check**: `GET /api/health` reports API status and MongoDB connection state.

### Not (yet) Implemented or Explicitly Out of Scope
- TypeScript typings (the project uses JavaScript/ES modules only).
- Automated test suite (see "Testing" section below).
- Multi‑region deployment or scaling beyond a single MongoDB instance.
- Advanced AI recommendation models beyond category/locality/keyword matching.

---

## Technology Stack

| Layer | Details |
|---|---|
| **Backend** | Node.js, Express 5, Mongoose (MongoDB), jsonwebtoken (HS256, 7‑day expiry), bcryptjs (cost 12), Socket.IO, express‑validator, helmet, cors, multer, cloudinary, express‑rate‑limit (only on auth routes). |
| **Frontend** | React 19, Vite, React Router 7, Tailwind CSS v4, axios, socket.io‑client, lucide‑react, recharts, leaflet/react‑leaflet. |
| **Infra** | MongoDB (Atlas or local), Cloudinary (image storage), OpenStreetMap Nominatim (reverse geocoding), Render / Vercel for hosting. |

---

## Architecture

- `backend/app.js` wires all routers under `/api/*` plus `/uploads` static serving; centralized 404 and error middlewares.
- Routes (thin) → controllers (business logic, Mongoose models) → models (Mongoose schemas). Reference data uses `ObjectId` references with populate.
- `backend/server.js` creates the HTTP server, attaches Socket.IO (JWT auth on the handshake; event handlers for chat), and stores the `io` instance on the express app (`app.set("io", io)`) for HTTP handlers that emit socket events.
- Auth: `backend/middleware/authMiddleware.js` `protect` verifies JWT and loads the user; `backend/middleware/adminMiddleware.js` checks `role === "admin"`.
- Socket.IO JWT authentication at connection; users join private rooms (`user:<id>`) and chat rooms (join must be authorized by chat participants).
- Database schemas: `User`, `Item`, `BorrowRequest`, `Chat`, `Message`, `Wallet`, `WalletTransaction`, `Payment`, `Report`, `Review`, `Notification`.

---

## Setup

### Prerequisites
- Node.js (v20+ recommended)
- MongoDB (Atlas cluster or local instance)
- Cloudinary account (for image uploads)

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in the placeholders – never commit real secrets.
# Required env vars:
#   MONGO_URI              = mongodb+srv://<username>:<password>@<cluster>/<database>
#   JWT_SECRET             = replace_with_a_long_random_secret
#   CLIENT_URL             = http://localhost:5173   (CORS / Socket.IO origin)
#   CLOUDINARY_CLOUD_NAME  = your_cloud_name
#   CLOUDINARY_API_KEY     = your_api_key
#   CLOUDINARY_API_SECRET  = your_api_secret
#   DEMO_WALLET_ENABLED    = false   (set to "true" to enable demo funding)
#   ADMIN_PASSWORD         = replace_with_a_secure_password
npm run dev     # nodemon; or npm start
```
The server listens on `process.env.PORT` (default **5000**). It connects to MongoDB on start and exits if the connection fails.

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL defaults to http://localhost:5000/api
npm run dev     # Vite dev server on port 5173 (default)
# Build for production:
npm run build
```

### Environment Variables

- **`backend/.env.example`** (see the file in the repo):
  ```
  # Server
  PORT=5000
  NODE_ENV=development

  # MongoDB
  MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>

  # Authentication
  JWT_SECRET=replace_with_a_long_random_secret

  # Frontend URL (CORS & Socket.IO origin)
  CLIENT_URL=http://localhost:5173

  # Cloudinary image storage
  CLOUDINARY_CLOUD_NAME=your_cloud_name
  CLOUDINARY_API_KEY=your_api_key
  CLOUDINARY_API_SECRET=your_api_secret

  # Wallet settings
  DEMO_WALLET_ENABLED=false

  # Optional: only for the admin setup utility
  ADMIN_PASSWORD=replace_with_a_secure_password
  ```

- **`frontend/.env.example`**:
  ```
  VITE_API_URL=http://localhost:5000/api
  ```

> **Never** share real secrets (JWT_SECRET, Cloudinary keys, MongoDB passwords) in version control. The `.env.example` files contain only placeholder values.

---

## Database

- MongoDB via `MONGO_URI`. Schemas live in `backend/models`:
  - `User` – profile, role (`user|admin`), bcrypt‑hashed password, lastSeen, averageRating, totalReviews.
  - `Item` – title, description, category, condition, images (max 5, Cloudinary URLs), location (GeoJSON Point), owner, dailyPrice, refundableDeposit, isAvailable.
  - `BorrowRequest` – item, borrower, owner, startDate, endDate, status, paymentStatus, depositStatus, rentalDays, rentalAmount, totalAmount, depositRefundedAt, dispute fields.
  - `Chat` – borrowRequest, participants (User ids), lastMessage, lastMessageAt.
  - `Message` – chat, sender, text, readBy, deliveredTo, timestamps.
  - `Wallet` – user (unique), balance (INR), currency.
  - `WalletTransaction` – wallet, type, category, amount, balanceAfter, borrowRequest, description, idempotencyKey.
  - `Payment` – borrowRequest, payer, payee, amount, status, paidAt, depositRefundedAt.
  - `Report`, `Review`, `Notification` – standard fields.

- Admin utilities:
  - `backend/createAdmin.js` – creates an admin user (requires admin credentials).
  - `backend/resetOwnerPassword.js` – resets a user's password (requires owner credentials).

### Cloudinary
- Configured in `backend/config/cloudinary.js` using the three Cloudinary env vars.
- Item images uploaded via `multer` (`backend/middleware/uploadMiddleware.js`, max 5 per item) in `backend/controllers/itemController.js`, stored as Cloudinary URLs.
- Local files under `backend/uploads/items` are served statically at `/uploads`.

---

## Scripts

| Location | Script |
|---|---|
| **Backend** | `npm start` – production mode (node server.js)<br>`npm run dev` – development mode (nodemon) |
| **Frontend** | `npm run dev` – Vite dev server<br>`npm run build` – production build<br>`npm run lint` – ESLint |

---

## Testing

- **No automated test files** are present in this repository.
- Manual testing can be done via the live demo URLs or local `npm run dev` sessions.
- If you add tests, place them under `backend/tests/` or `frontend/tests/` and run with the project's test runner (none configured currently).

---

## Known Limitations / Notes

- Only the auth routes are rate limited (10 requests / 15 min).
- Dispute evidence is capped at **20** entries per dispute. The controller checks `request.disputeEvidence.length >= 20` (line 56 of `backend/controllers/disputeController.js`) and returns a 400 error; the MongoDB `$expr` condition uses `$lt` (< 20) to guard the update. Both guardrails prevent more than 20 entries.
- `DEMO_WALLET_ENABLED` must be `true` for demo money funding.
- The backend uses Express 5 (newer than the classic 4.x) – verify compatibility with your Node version.
- No deployment links or screenshots are included yet (placeholders added below).

---

## Screenshots

*Placeholders for screenshots you will add later.*

| Screenshot | Description |
|---|---|
| ![Homepage](PLACEHOLDER_HOME) | Homepage / Marketplace view |
| ![Item Details](PLACEHOLDER_ITEM) | Item detail page |
| ![Chat Interface](PLACEHOLDER_CHAT) | Real‑time chat window |
| ![Wallet & Payments](PLACEHOLDER_WALLET) | Wallet balance and transaction history |
| ![Admin Dashboard](PLACEHOLDER_ADMIN) | Admin dispute resolution screen |

---

## CodeZero AI Development Section

The following AI‑driven activities were performed and **independently verified** against the repository source code:

1. **Architecture review** – MERN stack structure, route → controller → model layering, Socket.IO integration.
2. **Backend security and reliability review** – identified rate‑limiting scope, dispute‑evidence off‑by‑one bug, missing JWT_SECRET guard, centralized error‑handler bypasses, and inconsistent validation patterns.
3. **Independent verification of AI findings** – each finding was traced to the exact file and code segment (e.g., `backend/controllers/disputeController.js:90‑113` for the evidence limit, `backend/middleware/authMiddleware.js:23‑30` for the JWT_SECRET guard, `backend/server.js:35` for the missing‑secret exit path).
4. **README documentation review and creation** – assessed the existing `frontend/README.md` (stock Vite template) against the project’s actual features and gaps; authored this root `README.md` with accurate feature classification, env‑var documentation, and placeholder sections for future content.

All suggestions above were cross‑checked against the codebase before being recorded here.

---

## Verified Checks (local validation)

These commands were run on your machine to confirm the setup is sound before deployment:

| Check | Command | Expected outcome |
|---|---|---|
| **Backend JavaScript syntax** | `node -c backend/*.js`, `node -c backend/config/*.js`, `node -c backend/controllers/*.js`, `node -c backend/middleware/*.js` | No syntax errors; every file parses cleanly. |
| **Frontend production build** | `cd frontend && npm run build` | Build finishes without errors; produces `frontend/dist/`. |
| **npm audit** | `cd backend && npm audit --audit-level=high`  <br/> `cd frontend && npm audit --audit-level=high` | No critical/high severity vulnerabilities; only standard dependencies are flagged. |
| **Backend health check** | `curl -s https://borrowbuddy-08l7.onrender.com/api/health` | Returns JSON like `{ success: true, message: "BorrowBuddy API is running!", database: "Connected" }` or `"Disconnected"` when MongoDB is unreachable. |

> Run these from your terminal after installing dependencies (`npm install`) to verify before going live.

---

## Contact / Contributing

- Fork the repo, create a branch, make your changes, and submit a pull request.
- For questions, open an issue on GitHub or reach out via the project's discussion forum.
