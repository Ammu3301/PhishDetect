# PhishDetect – AI-Based Phishing URL Detection System

PhishDetect is a full-stack cybersecurity web application that screens suspicious URLs using a trained **Random Forest Classifier** over 21 lexical and structural URL features. Submitted URLs are never visited, fetched, or executed.

## Features

- **Protected Entry Gate**: Email/password registration and login with a personal **4–6 digit Security PIN** verification step, session lock button, and **Forgot Password** using a single-use 6-digit one-time reset code (no security questions & answers).
- **URL Scanner**: Validates web URLs (`http://` / `https://` only), extracts 21 features, runs real Random Forest inference, and shows clear outcome styling (`Potentially Legitimate` / `Potentially Phishing`), risk band, model-estimated score, and plain-language indicators.
- **MERN Stack Architecture**: Built with **MongoDB (Mongoose models in `server/models/`), Express.js, React.js, and Node.js**. Set `MONGODB_URI` in your environment to connect directly to MongoDB; when unset in preview, the backend uses a local SQLite fallback store seamlessly.
- **Multi-Language Support**: Instant UI language switching between **English**, **हिन्दी (Hindi)**, **తెలుగు (Telugu)**, and **Español (Spanish)**.
- **Python Flask ML Service**: Included in `ml_service/` (`feature_extraction.py`, `train_model.py`, `app.py`, `requirements.txt`). When `ML_SERVICE_URL` is set, the Express backend calls Flask `/predict`; otherwise, it runs the exact same trained Random Forest decision-tree ensemble from `ml_service/model_artifact.json`.

## Project Structure

```text
├── shared/
│   ├── types.ts                # Shared TypeScript interfaces
│   └── urlFeatures.ts          # URL validation, 21-feature extraction & indicators
├── ml_service/
│   ├── dataset/phishing_urls.csv
│   ├── feature_extraction.py   # Python mirror of shared/urlFeatures.ts
│   ├── train_model.py          # scikit-learn Random Forest trainer
│   ├── train_rf.ts             # Node/TS Random Forest trainer -> model_artifact.json
│   ├── model_artifact.json     # Trained 45-tree Random Forest & real test metrics
│   ├── app.py                  # Flask REST API (GET /health, POST /predict)
│   └── requirements.txt
├── server/
│   ├── db.ts                   # SQLite schema & connection (node:sqlite)
│   ├── auth.ts                 # scrypt hashing, HMAC Bearer tokens & middleware
│   └── mlEngine.ts             # Flask bridge + local trained Random Forest runner
├── server.ts                   # Express REST API & Vite integration
└── src/
    ├── services/api.ts         # In-memory Bearer token API client
    ├── components/
    │   ├── AuthGate.tsx        # Login, Register + PIN, PIN Keypad, Forgot Password
    │   ├── Navbar.tsx          # Sticky responsive navigation bar
    │   ├── MarqueeStrip.tsx    # Semantic <marquee> announcement bar
    │   ├── PredictionResultCard.tsx
    │   └── Footer.tsx
    └── pages/
        ├── HomePage.tsx
        ├── ScannerPage.tsx
        ├── DashboardPage.tsx
        ├── HistoryPage.tsx
        ├── AboutPage.tsx
        └── ContactPage.tsx
```

## Windows PowerShell Run Instructions

### 1. Start the Web App (Frontend + Express Backend + SQLite)
```powershell
npm install
npx tsx ml_service/train_rf.ts
npm run dev
```
Open `http://localhost:3000`.

### 2. Optional: Run the Separate Python Flask ML Service
```powershell
cd ml_service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python train_model.py
python app.py
```
Then set `ML_SERVICE_URL=http://127.0.0.1:5000` in your environment before running `npm run dev`.

## REST API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create account with password + 4–6 digit PIN |
| POST | `/api/auth/login` | Public | Verify password; returns `pin_required` stage token |
| POST | `/api/auth/verify-pin` | Pre-auth | Verify Security PIN; returns full session token |
| POST | `/api/auth/lock` | Auth | Re-lock session behind Security PIN |
| POST | `/api/auth/logout` | Pre-auth/Auth | Increment server `token_version` to revoke tokens |
| POST | `/api/auth/forgot-password` | Public | Issue single-use 6-digit reset code (10-min expiry) |
| POST | `/api/auth/reset-password` | Public | Verify code & update password (and optional PIN) |
| POST | `/api/scan` | Auth | Validate URL, run Random Forest, save & return scan |
| GET | `/api/scans` | Auth | List user scans with search/prediction/risk filters |
| GET | `/api/scans/:id` | Auth | Fetch single scan detail (owner only) |
| DELETE | `/api/scans/:id` | Auth | Delete single scan (owner only) |
| GET | `/api/dashboard/stats` | Auth | Compute live KPI totals and chart series from DB |
| GET | `/api/model/metrics` | Public | Return real held-out evaluation metrics & importances |
| POST | `/api/contact` | Auth | Save contact inquiry to database |

## Security Notes

- Passwords, PINs, and password-reset codes are hashed with `scrypt` and random per-record salts, compared via `crypto.timingSafeEqual`.
- Session tokens are signed with HMAC-SHA256 and kept strictly in React/JS memory (`Authorization: Bearer`), never in `localStorage` or `sessionStorage`.
- All SQLite queries are parameterized.
- Submitted URLs are never fetched or rendered as clickable links.
- Predictions are automated screening estimates, not guarantees of safety or maliciousness.
