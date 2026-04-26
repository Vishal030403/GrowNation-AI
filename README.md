<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# GrowNation

Full-stack AI skills app (Vite + React frontend, FastAPI backend).

## Live app

**Deployed on Render:** [https://grownation-ai-1.onrender.com](https://grownation-ai-1.onrender.com)

## AI Studio

View the project in AI Studio: [https://ai.studio/apps/b1ab0964-83f5-4833-a117-2389668e5051](https://ai.studio/apps/b1ab0964-83f5-4833-a117-2389668e5051)

## Run locally

**Prerequisites:** Node.js, Python 3 (for the backend)

### Frontend

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` or `.env.local` and set variables (including `VITE_AI_API_BASE_URL` for your API, e.g. `http://127.0.0.1:8000`).
3. Configure Gemini keys in `.env` / `.env.local`:
   - Global fallback: `GEMINI_API_KEY` or `GEMINI_KEYS`
   - Per use case (recommended):
     - `GEMINI_API_KEY_CHAT` / `GEMINI_KEYS_CHAT`
     - `GEMINI_API_KEY_JOBS` / `GEMINI_KEYS_JOBS`
     - `GEMINI_API_KEY_MAP` / `GEMINI_KEYS_MAP`
     - `GEMINI_API_KEY_POLICY` / `GEMINI_KEYS_POLICY`
     - `GEMINI_API_KEY_FUTURE` / `GEMINI_KEYS_FUTURE`
4. Run the app: `npm run dev`

### Backend

From the `backend` folder: install dependencies (`pip install -r requirements.txt`), configure `backend/.env` (see `.env.example` at repo root for variable names), set `FIREBASE_SERVICE_ACCOUNT_PATH` to your service account JSON, then start with:

`uvicorn main:app --reload --host 0.0.0.0 --port 8000`
