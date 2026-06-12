# 🚀 Reader OCR v4.1 — Enterprise HR Intelligence Platform
### *Hybrid AI Edge Architecture (Puter JS Keyless + Secure Cerebras Fallback)*

---

## 📋 Executive Overview
**Reader OCR v4.1** is a high-performance, GDPR-compliant, zero-infrastructure-cost CV extraction and consolidation platform designed for enterprise Talent Acquisition teams. 

Designed with a **hybrid client-server architecture**, the application operates **100% headlessly**. It parses resumes, extracts structured data, runs semantic fit analysis, and generates communications directly in the candidate's browser. Sensitive corporate prompts and failover API credentials are kept securely hidden behind Vercel serverless edge functions.

---

## 🏗️ System Architecture
The platform utilizes a **Plan A (Edge) / Plan B (Proxy)** hybrid execution pattern to ensure $0 API cost for guest/general requests, zero login frictions, and high-performance serverless reliability:

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter as HR Recruiter (Browser)
    participant Client as Client-Side App (app.js)
    participant Puter as Puter REST API (gpt-4o-mini)
    participant Proxy as Vercel Edge Serverless (/api)
    participant Cerebras as Cerebras WSE-3 Inference (gpt-oss-120b)

    Recruiter->>Client: Drag & Drop Resumes (PDF/DOCX)
    Client->>Puter: [Plan A] Direct Fetch Completions (Keyless/Anonymous)
    
    alt Plan A Success
        Puter-->>Client: Parsed CV JSON / Personalized Email
    else Plan A Fail (Rate Limit / Credit Exhaustion)
        Client->>Proxy: [Plan B] Fallback Secure POST Request
        Note over Proxy: Hides API Keys & System Prompts
        Proxy->>Cerebras: Edge-routed Inference Request
        Cerebras-->>Proxy: Ultra-speed JSON Output (~2,100 tok/sec)
        Proxy-->>Client: Parsed JSON / Email content
    end
    
    Client-->>Recruiter: Update Grid, Charts, & Communications Panel
```

### Key Architectural Pillars:
1. **Headless Privacy Shield**: All document parsing (via `PDF.js` & `Mammoth.js`), excel compilations, and dashboard metrics generation happen **locally in the browser memory**. No candidate CV data is ever written to a database or retained on a server.
2. **Puter JS REST Bypass**: Bypasses the traditional Puter.js SDK login wrappers which force interactive browser popups. Instead, it queries Puter's OpenAI-compatible completions endpoint directly without an authorization header, allowing completely silent, keyless guest query execution.
3. **Secure Vercel Fallback**: On client-side failure or rate limits, the app seamlessly falls back to `/api/parse` and `/api/generate-email`. These serverless functions execute at the edge, protecting corporate API keys (`CEREBRAS_API_KEY`) and system rubrics from client-side network inspection.

---

## 🌟 Key Platform Innovations

### 1. Unified Recruitment Campaign Configuration
HR teams can upload an Excel positions master list. The engine dynamically maps positions and target locations, allowing the AI to run semantic candidate-job matching.

### 2. Multi-Excel Deduplication & Scenario Collator
A standalone Power BI utility (`excel_collator.html`) that allows HR to merge different batch spreadsheets. It automatically:
* Deduplicates rows based on case-insensitive matches for Email, Mobile, and Name.
* Populates a **Removed Duplicates Log** containing the profiles of all filtered candidates and links them directly to the candidate record they conflicted with.
* Filters pipelines dynamically by skills, locations, designation, or custom criteria.

### 3. Candidate Communications Center
Generates ready-to-use candidate emails in two distinct recruiter templates:
* **Shortlist Outreach (Suitable)**: Direct, professional invitation to schedule a call, mentioning the specific target position.
* **Encouraging Rejections (Not Selected)**: Motivating, supportive decline copies that keep the candidate engaged and store their resume for the group's database.

---

## 📁 Project Structure
```text
v4.1/
├── api/
│   ├── parse.js              # Serverless CV JSON extraction proxy
│   └── generate-email.js     # Serverless recruiter email generation proxy
├── app.js                    # Core app logic (Parsing, PDF/Excel generation, AI routing)
├── excel_collator.html       # Standalone dynamic Power BI deduplication tool
├── index.html                # Main candidate analytics dashboard & email panel
├── styles.css                # Tailored custom CSS animations and variables
├── vercel.json               # Backend edge routing rules
└── package.json              # App metadata and dependencies
```

---

## 🚀 Production Deployment Checklist

### Step 1: Push Code to Repository
Commit the `v4.1` directory and push it to your private GitHub repository:
```bash
git add .
git commit -m "release: v4.1 production release"
git push origin main
```

### Step 2: Deploy to Vercel Edge
1. Import the repository into your **Vercel Dashboard**.
2. Set the **Root Directory** to `v4.1` (or root if deployed globally).
3. Configure the following **Environment Variables** in Vercel Project Settings:
   * **`CEREBRAS_API_KEY`**: Your secure Cerebras API access key (e.g. `csk-4p8j5...`).
4. Click **Deploy**. Vercel will configure edge functions and establish global CDNs automatically.
