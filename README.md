# EveriKobo

> Turning traders' notebooks into verified financial identities.

---

## Team

| Name | Role |
|------|------|
| Oluwagbemiga Opeyemi | ML Engineer & Product |
| Ifenkwe  Chijindu | Backend & Frontend Engineer |

---

## Industry

Fintech — Financial Inclusion

## Target Users

Informal traders and small business owners in Nigeria — market vendors, provisions sellers, artisans, and petty traders — who keep handwritten business records and are seeking access to microfinance loans but are excluded from formal credit because their records are not legible to lenders.

---

## Technology Stack

**ML Microservice:** Python, FastAPI, River ML, scikit-learn (Isolation Forest), NumPy, Upstash Redis, Docker, Railway

**Web Application:** Next.js 15, Node.js, Supabase (PostgreSQL), Groq (AI Vision + Chatbot), Railway

---

## Problem Statement

According to the Moniepoint Informal Market Economy Report 2025, 40 million informal traders contribute 65% of Nigeria's GDP, yet fewer than 6% have ever accessed a loan above ₦1 million.

Alternative credit facilities like Ajo, Market Union Cooperatives, and MFBs exist but remain insufficient to give informal traders access to the growth capital needed to expand their businesses. Traditional loan applications rely on bank statements, which cannot capture the full picture of how an informal business is doing. Many traders keep detailed handwritten records, but handwritten records are financially invisible to lenders.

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
│                  Next.js Frontend + API                  │
└──────────────────────────┬──────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js Server-Side API Routes              │
│                                                          │
│   Auth · Trader Records · EveriScore Scheduler           │
│   Chatbot · MFB Referral Pipeline                        │
└────────────┬────────────────────────┬───────────────────┘
             │                        │
             ▼                        ▼
┌────────────────────┐   ┌────────────────────────────────┐
│   Supabase         │   │     Python ML Microservice      │
│   (PostgreSQL)     │   │                                  │
│                    │   │  POST /fraud-check               │
│  traders           │   │  POST /score                     │
│  transactions      │   │  GET  /baselines                 │
│  sessions          │   │  POST /baselines                 │
│  fraud_checks      │   └──────────────┬─────────────────┘
└────────────────────┘                  │
                                        ▼
                         ┌──────────────────────────────┐
                         │            Redis             │
                         │  River baseline persistence   │
                         └──────────────────────────────┘
```

---

## ML Service Setup

**Requirements:** Python 3.11+, pip

Option 1 — Docker (recommended):

```bash
# From the repository root
docker-compose up --build
```

This starts both the `ml` service and a local Redis container together.

Option 2 — Manual:

```bash
cd ml
python3 -m venv venv
source venv/bin/activate        # Mac/Linux
pip install -r requirements.txt
cp .env.example .env            # fill in values
uvicorn main:app --reload --port 8000
```

Note: for manual setup, Redis must be running locally. See https://redis.io/docs/getting-started/installation

**Environment variables (ml/.env.example):**
```
EVERIKOBO_API_KEY=<your-api-key>
MIN_BASELINE_COUNT=10
REDIS_URL=redis://localhost:6379/0
REDIS_DRIVER=default                    # use "upstash_driver" for Upstash
UPSTASH_REDIS_REST_URL=<upstash-url>    # only needed if REDIS_DRIVER=upstash_driver
UPSTASH_REDIS_REST_TOKEN=<upstash-token>
```

**Test the service:**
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

## Web App Setup

The `web/` directory is a Next.js 15 app serving both the trader-facing UI and all server-side API routes.

**Requirements:** Node.js 22+, npm

```bash
cd web
npm install
cp .env.local.example .env.local   # fill in values
npm run dev
```

**Environment variables (`web/.env.local`):**
```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
GROQ_API_KEY=<groq api key>
ML_SERVICE_URL=https://team-obsidian-production.up.railway.app
ML_API_KEY=<everikobo api key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CRON_SECRET=<any secret string>
```

**Railway deployment:**
- Set Root Directory to `web` in Railway service settings
- Add all environment variables above in Railway → Variables

---

## Live Demo

- **Frontend/Backend:** https://team-obsidian-production-801c.up.railway.app
- **ML Service:** https://team-obsidian-production.up.railway.app

Click **Try demo account** on the login page to explore with pre-loaded trader data.

---

## Key Design Decisions

**Why rule-based EveriScore and not ML?**
Credit decisions that affect loan access must be explainable to regulators and MFB loan officers. A neural network cannot explain why a score dropped. Our rule-based computation can: revenue became more erratic, margins thinned, upload regularity dropped.

**Why does the fraud model not update on flagged data?**
Updating the River streaming baseline with fraudulent ratios would contaminate the market baseline over time, gradually training the model to accept fraud as normal. Only legitimate ratios update the baseline.

**Why Upstash Redis for baseline persistence?**
River's online learning state lives in RAM. On service restart, all learned market baselines are lost. Upstash Redis provides durable persistence over HTTPS — necessary because Railway blocks outbound TCP on port 6379, making standard Redis connections impossible from Railway deployments.

---

## References

- [Moniepoint Informal Market Economy Report 2025](https://informalreport.moniepoint.com/)
- [EFInA Access to Financial Services Survey 2023](https://efina.org.ng/wp-content/uploads/2024/03/A2F-2023-Event-Day-Presentation-Version4-1.pdf)
- [River online machine learning](https://riverml.xyz/latest/)
- [scikit-learn Isolation Forest documentation](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html)