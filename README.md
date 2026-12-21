# 🚀 Reader OCR v4.1 — Enterprise-Grade Cognitive Candidate Pipeline Engine
### *Edge-Optimized, GDPR-Compliant, Zero-Infrastructure-Cost Resume Parsing & Scenario Deduplication System*

👉 Live URL: https://readerocr.vercel.app

---

## 🏛️ Executive & Architectural Overview

**Reader OCR v4.1** is a high-throughput candidate parsing and semantic evaluation platform designed for modern enterprise talent acquisition. Built with a **headless, edge-first hybrid architecture**, the platform addresses the classic trade-off between **high-performance AI capabilities**, **zero server-side data footprint**, and **$0 running infrastructure cost**.

By shifting computation directly to the client browser and leveraging edge-routed serverless functions as a secure gateway, the system achieves enterprise-grade security and GDPR compliance. No candidate CV data is ever written to, cached, or retained on an external server.

```mermaid
sequenceDiagram
    autonumber
    actor HR as HR Recruiter (Browser)
    participant Client as Client-Side App (app.js)
    participant Puter as Puter REST API (gpt-4o-mini)
    participant Proxy as Vercel Edge Serverless (/api)
    participant Cerebras as Cerebras WSE-3 Edge (gpt-oss-120b)

    HR->>Client: Drag & Drop Resumes (PDF/DOCX)
    Note over Client: Parses PDF/DOCX via Client-Side Workers
    Client->>Puter: [Plan A] Direct Fetch Completions (Keyless/Anonymous)
    
    alt Plan A Success (0 Cost)
        Puter-->>Client: Extract Profile JSON / Personalize Emails
    else Plan A Fail (Rate Limits or Credit Exhaustion)
        Client->>Proxy: [Plan B] Fallback Secure POST Request
        Note over Proxy: Hides API Keys & System Prompts
        Proxy->>Cerebras: Server-to-Server Edge Call
        Cerebras-->>Proxy: Ultra-speed JSON Output (~2,100 tok/sec)
        Proxy-->>Client: Transmit Clean JSON / Email content
    end
    
    Client-->>HR: Populate Interactive Grid & Communications Center
```

---

## 🛠️ Key Technical Innovations & System Design

### 1. Hybrid AI Execution Chain (Auto-Negotiation & Failover)
* **Plan A (Edge-Client)**: To achieve zero API overhead, the frontend initiates direct, keyless browser `fetch` requests to Puter’s completions interface (`https://api.puter.com/puterai/openai/v1/chat/completions`). By calling the REST endpoint directly and completely omitting the `Authorization` header, the app bypasses the SDK's interactive login modals, providing a silent, popup-free guest experience.
* **Plan B (Edge-Proxy)**: If the client hits Puter's anonymous rate limits or returns a `402 (Payment Required)` code, the application catches the error and instantly switches to the Vercel backend proxy (`/api/parse`). The proxy securely forwards the prompt to Cerebras WSE-3 edge inference using the serverless-injected `CEREBRAS_API_KEY`, guaranteeing maximum service availability.

### 2. Standalone Power BI Multi-Excel Deduplicator (`excel_collator.html`)
Recruiters often compile candidate spreadsheets in different batches. The deduplicator acts as a localized data-warehouse collator:
* **Deduplication Heuristics**: Merges multi-sheet uploads and filters entries by running case-insensitive cross-checks against `emailId`, `mobileNo`, and `candidateName`.
* **Audit-Trace Log**: Saves all deleted entries in a separate collapsible **"Removed Duplicates Log"** and links each duplicate back to the accepted candidate record's ID to maintain audit logs.
* **Dynamic Pipeline Filtering**: Generates multi-choice filters on columns (Skills, Location, Designation) using pure client-side hash maps.

### 3. Candidates Communications Center (HR Outboxing)
Generates simple, clean, and professional emails directly inside the browser using candidate metadata.
* **Shortlist Invitation**: Prepares direct, congratulations-focused interview scheduling emails.
* **Empathetic Decline**: Generates warm, encouraging rejections that keep candidates motivated and opt them into the talent pool.
* **Generation Modes**: Can compile static templates locally or call AI dynamically for personalization.

---

## 🔒 Security, Compliance & Data Governance

* **Zero-Server Footprint (Headless)**: The platform parses files (`PDF.js` & `Mammoth.js` word extraction) and compiles Excel spreadsheets (`SheetJS`) in-browser. Resume text is only stored in active browser memory and discarded upon tab closure.
* **Edge Proxy Protection**: All system prompts, campaign positions, and API keys are stored as Vercel environment variables and processed on Vercel's edge network, completely protecting sensitive keys from client-side network inspection.

---

## 📁 Repository Map
```text
v4.1/
├── api/
│   ├── parse.js              # Edge function for secure CV parsing fallback
│   └── generate-email.js     # Edge function for secure email personalization
├── app.js                    # Frontend orchestrator, AI router, & Excel builder
├── excel_collator.html       # Standalone dynamic Power BI deduplication tool
├── index.html                # Recruiter dashboard, Privacy card, & Communication panel
├── styles.css                # CSS Variables, scrollbar styles, & animations
├── vercel.json               # Vercel edge routing configurations
└── package.json              # App dependencies & scripts
```

---

## 🚀 Production Deployment Blueprint

### 1. Push to Repository
Add the directory to your Git setup and push it to your private GitHub repository:
```bash
git add .
git commit -m "feat: release v4.1 core candidate engine with edge failover"
git push origin main
```

### 2. Configure Vercel Project
1. Log in to your **Vercel Dashboard** and import your repository.
2. Set the **Root Directory** to `v4.1` (or root depending on repo configuration).
3. Under **Environment Variables**, add the following key:
   * **`CEREBRAS_API_KEY`**: Your server-side Cerebras WSE key.
4. Click **Deploy**. Vercel will deploy your edge serverless functions and host the static files globally.
