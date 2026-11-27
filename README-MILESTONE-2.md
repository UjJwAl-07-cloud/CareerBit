# CareerBit — Milestone 2 Build & Run Guide

## Prerequisites
- Node.js 20+ and npm
- MongoDB local service or MongoDB Atlas database
- Firebase project with Google sign-in enabled
- OpenRouter API key
- Razorpay test keys (only for payment demonstration)

## 1. Backend setup
Open a terminal in `backend`:

```bash
npm ci
```

Copy `.env.example` to `.env`, then fill in your real private values:

```bash
# Windows PowerShell
Copy-Item .env.example .env
# macOS/Linux
cp .env.example .env
```

Start the API:

```bash
npm run dev
```

Health check: `http://localhost:8000/api/health`

## 2. Frontend setup
Open a second terminal in `frontend`:

```bash
npm ci
```

Copy `.env.example` to `.env` and set the Firebase web API key and Razorpay test key ID.

```bash
# Windows PowerShell
Copy-Item .env.example .env
# macOS/Linux
cp .env.example .env
```

Start Vite:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## 3. Environment variable boundaries
Backend-only secrets: `JWT_SECRET`, `MONGO_URL`, `OPENROUTER_API_KEY`, `RAZORPAY_KEY_SECRET`.
Frontend variables must use the `VITE_` prefix and must never contain server secrets.
The Firebase web API key is a client identifier and is also used by the backend Identity Toolkit token validation request; it is not a private service-account key.

## 4. MVP demonstration path
1. Sign in with Google.
2. Open Start Interview.
3. Choose role, experience, and Technical or HR mode.
4. Optionally upload a PDF resume under 5 MB and analyze it.
5. Generate five role-tailored questions.
6. Answer each question by typing or using supported browser speech recognition.
7. Complete the interview and review the category scores and per-question feedback.
8. Open Interview History, revisit the report, and download its PDF.
9. If payment sandbox configuration is available, demonstrate a paid plan using Razorpay test mode only.

## 5. Security and implementation notes
- Google ID tokens are validated server-side through Firebase Identity Toolkit before the application JWT is issued.
- Interview answer, finish, and report endpoints query by both interview ID and authenticated user ID.
- AI score values are constrained to the 0–10 range; malformed AI output is rejected.
- Paid plan amounts and credit quantities are defined by the backend; browser-supplied amounts/credits are ignored.
- Payment signatures are compared using a constant-time comparison.
- The frontend API origin is configurable with `VITE_API_URL`.

## 6. Validation status
Automated unit tests for scoring utilities are included: run `npm test` from `backend`.
Run `npm run lint` and `npm run build` from `frontend`.
A full live validation still requires installing dependencies, setting local environment variables, starting MongoDB, and testing with valid Firebase/OpenRouter/Razorpay sandbox credentials. Do not report live integration or performance results until measured.
