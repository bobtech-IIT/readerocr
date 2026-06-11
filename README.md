# Reader OCR V4.1 — Cerebras Hardcoded Edition

This is a premium, zero-config, zero-cost edition of **Reader OCR** designed specifically for HR departments. It is pre-configured to use **Cerebras Inference** running the high-performance **gpt-oss-120b** model via a secure serverless proxy.

## Architecture

To prevent API key exposure (jailbreaking) in browser client-side JavaScript, this version implements a secure proxy architecture:

1. **Frontend (`index.html`, `app.js`)**: Runs purely in the user's browser, handles PDF/DOCX parsing, displays interactive dashboards, and builds C-Suite reports. It makes request calls to our backend proxy at `/api/parse`.
2. **Serverless Backend Proxy (`api/parse.js`)**: Runs securely on Vercel's edge network. It hides the Cerebras API key and system prompts from frontend users.
3. **AI Provider (Cerebras WSE-3)**: Processes structural resume mapping at blistering speed (~2,100 tokens/second).

---

## Deployment to Vercel (GitHub Integration)

Since your Vercel account is already connected to GitHub, follow these simple steps to deploy:

1. **Push the `v4.1` directory** to your GitHub repository.
2. Go to your [Vercel Dashboard](https://vercel.com) and click **Add New Project**.
3. Select the repository and set the Root Directory to `v4.1`.
4. under **Environment Variables**, add:
   - **Key**: `CEREBRAS_API_KEY`
   - **Value**: `csk-4p8j53vwfmwhckpvdt5xep4h2jx4tt68fjncvj3nrmtkdvvn`
5. Click **Deploy**. Vercel will build the frontend and serve the secure serverless proxy function under `/api/parse` automatically.

## Repository Link
This repository is hosted privately at https://github.com/bobtech-IIT/readerocr

