# EveriKobo

> Turning traders' notebooks into verified financial identities.

---

## Team

| Name | Role |
|------|------|
| Oluwagbemiga Opeyemi  | ML Engineer & Product |
| Ifenkwe Praise | Backend & Frontend Engineer |

---

## Problem Statement

According to the Moniepoint Informal Market Economy Report 2025, 40 million informal traders contribute 65% of Nigeria's GDP, yet fewer than 6% have ever accessed a loan above ₦1 million.

This is not because alternative credit facilities — Ajo, Market Union Cooperatives, MFBs — are not doing their best. They are insufficient to give traders access to the growth capital needed to expand their businesses. Traditional loan applications rely on bank statements, which cannot capture the full picture of how an informal business is doing. Many traders keep detailed handwritten records, but handwritten records are financially invisible to lenders.

---

## Solution

We built EveriKobo — a bookkeeping application that turns a trader's notebook into a verified financial identity.

---

## How It Works

1. AI scans the trader's notebook photo, the trader confirms the extracted records, and the verified entry is saved to the database.
2. A score called EveriScore is computed and used to place the trader in a tier — Red, Yellow, or Green. A Green tier automatically unlocks MFB loan referrals.

---

## AI Integration

### 1. AI Vision Layer
Reads handwritten notebook photos and extracts transaction records automatically. Includes few-shot learning so the AI learns from mistakes the trader has corrected — particularly mis-categorised entries — improving accuracy over time without retraining.

### 2. EveriScore Engine
Rule-based math, not ML. Credit decisions must be explainable to regulators, so the score is computed from four interpretable signals: Revenue Consistency, Income Trend, Upload Regularity, and Gross Margin. Each signal is weighted and combined into a final score that determines tier placement.

### 3. Fraud Detection
To protect our MFB partners from receiving a high proportion of fraudulent referrals, we run four fraud checks on every EveriScore computation. Each failed check applies a penalty multiplier that reduces the score.

**River Online Streaming** — each trader submission updates a streaming model in real time. The model compares a trader's income-expense ratio against other traders in the same category. Large deviations are flagged as fraud. Importantly, flagged ratios do not update the model — this prevents fraudulent submissions from contaminating the market baseline.

**ADWIN (Adaptive Windowing)** — detects sudden structural shifts in market conditions, such as a spike in fuel prices that causes an industry-wide change in expense ratios. When drift is detected, the baseline resets immediately so honest traders are not penalised for economic conditions outside their control.

**Revenue Anomaly Detection** — flags unusual spikes in a trader's daily revenue relative to their own historical pattern. Uses Isolation Forest for traders with 14 or more days of data, and falls back to Z-score for traders with fewer than 14 days.

**Velocity Triangulation** — compares notebook-recorded revenue against digital inflows from the trader's bank account. Based on EFInA findings that informal traders process at most 10 to 15% of transactions digitally, a trader whose digital inflows fall below 15% of their claimed notebook revenue attracts a penalty.

### 4. Financial Chatbot
Answers natural language questions using the trader's own verified records. For each query, the trader's full transaction history is retrieved from the database and passed to the AI as context. The AI reasons over the actual data — it does not guess or fabricate figures because the real numbers are always in context.

Example questions: *"How much did I spend on goods last week?"*, *"What was my best sales day this month?"*, *"Am I spending more than last month?"*

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  React Native Frontend                   │
└──────────────────────────┬──────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  Node.js Backend (API)                   │
│                                                          │
│   Auth · Trader Records · EveriScore Scheduler           │
│   Chatbot · MFB Referral Pipeline          │
└────────────┬────────────────────────┬───────────────────┘
             │                        │
             ▼                        ▼
┌────────────────────┐   ┌────────────────────────────────┐
│   PostgreSQL DB    │   │     Python ML Microservice      │
│                    │   │                                  │
│  traders           │   │  POST /fraud-check               │
│  transactions      │   │  POST /score                     │
│  sessions          │   │  GET  /baselines                 │
│  fraud_checks      │   │  POST /baselines                 │
└────────────────────┘   └──────────────┬─────────────────┘
                                        │
                                        ▼
                         ┌──────────────────────────────┐
                         │     Upstash Redis             │
                         │  River baseline persistence   │
                         └──────────────────────────────┘
```

---

## ML Service Setup

**Requirements:** Python 3.11+, pip

**ML Service Setup**

Option 1 — Docker (recommended):

```bash
# From the repository root next to docker-compose.yml
docker-compose up --build
```

This starts both the `ml` service and the `redis` container together. The ML service reads environment variables from the root `.env` file and connects to Redis using the service name `redis`.

Option 2 — Manual:

```bash
# 1. Navigate to the ml directory
cd ml

# 2. Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate        # Mac/Linux
# venv\Scripts\activate         # Windows

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment variables
cp .env.example .env
# Edit .env and fill in your values

# 5. Start the ML service
uvicorn main:app --reload --port 8000
```

Note: for manual setup, Redis must be running locally before starting the ML service. See https://redis.io/docs/getting-started/installation for installation instructions.

**Environment variables (ml/.env.example):**
```
EVERIKOBO_API_KEY=<EVERIKOBO_API_KEY>
MIN_BASELINE_COUNT=<MIN_BASELINE_COUNT>
REDIS_URL=<REDIS_URL>
REDIS_DRIVER=upstash_driver or default for normal redis connection
# if default redis is used no need for the next two variables
UPSTASH_REDIS_REST_URL=<UPSTASH_REDIS_REST_URL>
UPSTASH_REDIS_REST_TOKEN=<UPSTASH_REDIS_REST_TOKEN>
```

**Test the service is running:**
```bash
curl http://localhost:8000/health
```

**Example fraud check request:**
```bash
curl -X POST http://localhost:8000/fraud-check \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "trader_id": "demo-trader-001",
    "daily_revenues": [45000, 48000, 52000, 43000, 47000, 150000],
    "total_revenue": 850000,
    "total_expenses": 320000,
    "trader_category": "general_trade",
    "upload_history": [],
    "notebook_revenue_daily_avg": 20000.0,
    "digital_payment_sources": []
  }'
```

**Example EveriScore request:**
```bash
curl -X POST http://localhost:8000/score \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "trader_id": "demo-trader-001",
    "daily_revenues": [45000, 48000, 52000, 43000, 47000, 49000],
    "total_revenue": 850000,
    "total_cogs": 340000,
    "total_expenses": 320000,
    "consistency_ratio": 0.85,
    "days_tracked": 30
  }'
```

---

## Web App Setup (Frontend + Backend API)

The `web/` directory is a Next.js 15 app that serves both the trader-facing UI and all server-side API routes (`/api/scan`, `/api/score`, `/api/fraud`, `/api/insights`, `/api/transactions`, `/api/baselines`).

**Requirements:** Node.js 22+, npm

**Local setup:**

```bash
cd web
npm install
cp .env.local.example .env.local   # fill in values below
npm run dev
```

**Environment variables (`web/.env.local`):**
```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>

# Groq (AI vision + chat)
GROQ_API_KEY=<groq api key>

# ML microservice
ML_SERVICE_URL=https://team-obsidian-production.up.railway.app
ML_API_KEY=<everikobo api key>

# App URL (used for auth redirects)
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Cron endpoint auth
CRON_SECRET=<any secret string>
```

**Railway deployment:**
- Set Root Directory to `web` in Railway service settings
- Add all environment variables above to Railway → Variables
- Start command is automatically detected as `npm run start`

---

## Live Demo

- **Frontend + API:** *https://team-obsidian-production-801c.up.railway.app*
- **ML Service:** *https://team-obsidian-production.up.railway.app*

Click **Try demo account** on the login page to explore with pre-loaded trader data.

---

## Key Design Decisions

**Why rule-based EveriScore and not ML?**
Credit decisions that affect loan access must be explainable to regulators and to MFB loan officers. A neural network cannot explain why a score dropped. Our rule-based computation can: revenue became more erratic, margins thinned, upload regularity dropped.

**Why does the fraud model not update on flagged data?**
Updating the River streaming baseline with fraudulent ratios would contaminate the market baseline over time, gradually training the model to accept fraud as normal. Only legitimate ratios update the baseline.

**Why Upstash Redis for baseline persistence?**
River's online learning state lives in RAM. On service restart, all learned market baselines would be lost. Redis provides durable persistence across restarts without requiring a full database for what is essentially a key-value snapshot of the model state.

---

## References

- Moniepoint Informal Market Economy Report 2025
- EFInA Access to Financial Services Survey 2023