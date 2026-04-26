<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b1ab0964-83f5-4833-a117-2389668e5051

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Configure Gemini keys in `.env` / `.env.local`:
   - global fallback: `GEMINI_API_KEY` or `GEMINI_KEYS`
   - per use case (recommended):
     - `GEMINI_API_KEY_CHAT` / `GEMINI_KEYS_CHAT`
     - `GEMINI_API_KEY_JOBS` / `GEMINI_KEYS_JOBS`
     - `GEMINI_API_KEY_MAP` / `GEMINI_KEYS_MAP`
     - `GEMINI_API_KEY_POLICY` / `GEMINI_KEYS_POLICY`
     - `GEMINI_API_KEY_FUTURE` / `GEMINI_KEYS_FUTURE`
3. Run the app:
   `npm run dev`
