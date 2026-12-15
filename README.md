# AI Radar -- Multi-Agent AI News Aggregator

AI Radar is an automated, multi-user AI news aggregation platform. Every day at 9:00 PM IST, a scheduled pipeline collects recent AI content from OpenAI, Anthropic, YouTube, and Hacker News, summarizes and ranks articles using open-source LLMs on Groq, and sends personalized email briefings to subscribers. A Next.js web dashboard displays the latest curated digests and lets new readers subscribe with their topic preferences.

Built by Grishmank Parate (Dual Degree CSE, IIITDM Kancheepuram).

---

## Key Features

- **Multi-Source Ingestion**: Collects recent posts and videos over a 72-hour rolling window from OpenAI RSS, Anthropic research/engineering feeds, YouTube AI channels (with transcripts), and Hacker News (Algolia Search API).
- **Three-Agent LLM Pipeline**:
  1. **Digest Agent** (`app/agent/digest_agent.py`): Summarizes raw transcripts and articles into structured Pydantic outputs.
  2. **Curator Agent** (`app/agent/curator_agent.py`): Performs one shared global ranking across the candidate pool (`O(1)` LLM calls), followed by lightweight per-subscriber topic filtering so token usage stays low as subscriber count grows.
  3. **Email Agent** (`app/agent/email_agent.py`): Writes a short personalized introduction and renders a responsive HTML newsletter.
- **Live Briefing Dashboard (`frontend/`)**: Next.js 14 application backed by Neon PostgreSQL showing indexed digests, source filters, pipeline status, and a subscription form with one-click unsubscribe support.
- **Zero-Cost Cloud Stack**: Runs on Groq free-tier inference (`openai/gpt-oss-20b` with automatic model fallback), Neon Serverless PostgreSQL, Gmail SMTP / Resend delivery, Vercel, and GitHub Actions.

---

## System Architecture

```text
+-------------------------------------------------------------------+
|                        Web Layer (Vercel)                         |
|  Next.js Dashboard (frontend/)                                    |
|   - GET  /api/overview     -> live digests, source counts, stats  |
|   - POST /api/subscribe    -> register / reactivate subscribers   |
|   - GET  /api/unsubscribe  -> one-click unsubscribe               |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                  Neon Serverless PostgreSQL                       |
|  Tables: users, digests, email_logs,                              |
|          youtube_videos, openai_articles,                         |
|          anthropic_articles, hackernews_stories                   |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|             Daily Pipeline (GitHub Actions - 21:00 IST)           |
|  1. Scrapers      -> fetch new items from 4 sources into DB       |
|  2. Pre-process   -> extract YouTube transcripts & article text   |
|  3. Digest Agent  -> generate structured summaries via Groq LLM   |
|  4. Curator Agent -> rank candidate digests once globally         |
|  5. Email Service -> personalize, send via Gmail SMTP / Resend,   |
|                      and record delivery status in email_logs     |
+-------------------------------------------------------------------+
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| **LLM Inference** | Groq API (`openai/gpt-oss-20b` with fallback to `qwen/qwen3.8-27b` and `openai/gpt-oss-120b`), Pydantic |
| **Backend & ORM** | Python 3.12, SQLAlchemy, `feedparser`, `youtube-transcript-api`, `beautifulsoup4` |
| **Database** | Neon Serverless PostgreSQL (production) / SQLite (local fallback) |
| **Email Delivery** | Gmail SMTP (`smtplib` with port 465 SSL and port 587 STARTTLS fallback) / Resend API |
| **Automation & Hosting** | GitHub Actions (`cron: '30 15 * * *'`), Vercel |

---

## Repository Structure

```text
ai-news-aggregator/
├── .github/workflows/
│   └── daily_digest.yml          # Daily cron job (15:30 UTC / 9:00 PM IST)
├── app/
│   ├── agent/
│   │   ├── llm_client.py         # Groq/Gemini/OpenAI/Ollama client with retries and model fallback
│   │   ├── digest_agent.py       # Summarizes raw content into structured digests
│   │   ├── curator_agent.py      # Ranks digests against profile interests with fallback
│   │   └── email_agent.py        # Generates newsletter intro and markdown output
│   ├── database/
│   │   ├── connection.py         # PostgreSQL connection pool and SQLite fallback
│   │   ├── create_tables.py      # Creates database schema
│   │   ├── models.py             # SQLAlchemy models
│   │   └── repository.py         # Database queries and logging
│   ├── profiles/
│   │   └── user_profile.py       # Default profile for single-user local mode
│   ├── scrapers/
│   │   ├── openai.py             # OpenAI blog RSS scraper
│   │   ├── anthropic.py          # Anthropic news/research/engineering scraper
│   │   ├── youtube.py            # YouTube channel RSS + transcript scraper
│   │   └── hackernews.py         # Hacker News AI story scraper (Algolia API)
│   ├── services/
│   │   ├── email_service.py      # Resend + Gmail SMTP sender and HTML template builder
│   │   ├── process_anthropic.py  # Converts Anthropic posts to markdown
│   │   ├── process_youtube.py    # Fetches missing video transcripts
│   │   ├── process_digest.py     # Batch digest creation orchestrator
│   │   ├── process_curator.py    # Standalone curation runner
│   │   └── process_email.py      # Multi-user ranking, filtering, and dispatch
│   ├── config.py                 # Configured YouTube channel IDs
│   ├── daily_runner.py           # 5-step pipeline orchestrator
│   ├── example.env               # Environment variable template
│   └── runner.py                 # Runs all four scrapers
├── docker/
│   └── docker-compose.yml        # Optional local PostgreSQL container
├── frontend/                     # Next.js web portal and API routes
│   ├── app/
│   │   ├── api/
│   │   │   ├── overview/route.ts # Public feed and pipeline telemetry endpoint
│   │   │   ├── subscribe/route.ts# Subscriber registration and reactivation
│   │   │   └── unsubscribe/route.ts # One-click unsubscribe handler
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx              # Briefing dashboard and subscription UI
│   ├── lib/db.ts                 # Shared Neon PostgreSQL pool
│   └── package.json
├── scripts/
│   ├── list_groq_models.py       # Lists models available on the configured Groq key
│   └── test_groq_models.py       # Verifies Groq model completions
├── main.py                       # Pipeline entry point
└── pyproject.toml                # Python project metadata and dependencies
```

---

## Local Setup

### 1. Prerequisites
- Python 3.12+
- Node.js 18+
- A Groq API key (`https://console.groq.com`)
- A Neon PostgreSQL connection string (`https://neon.tech`) or local SQLite
- A Gmail App Password (`https://myaccount.google.com/apppasswords`) or Resend API key

### 2. Configure Environment Variables
Copy `app/example.env` to `.env` in the project root:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b

MY_EMAIL=your_email@gmail.com
APP_PASSWORD=your_16_char_gmail_app_password

DATABASE_URL=postgresql://user:password@ep-something.neon.tech/neondb?sslmode=require
USE_POSTGRES=true
```

### 3. Run the Python Pipeline

```bash
pip install openai pydantic python-dotenv feedparser beautifulsoup4 markdown markdownify sqlalchemy youtube-transcript-api psycopg2-binary requests
python app/database/create_tables.py
python main.py
```

### 4. Run the Next.js Dashboard

```bash
cd frontend
npm install
# Create frontend/.env.local with DATABASE_URL=...
npm run dev
```

Open `http://localhost:3000` to view the live briefing dashboard and subscribe.

---

## Deployment

### Vercel (Frontend)
1. Import this repository in Vercel and set the **Root Directory** to `frontend`.
2. Add `DATABASE_URL` to Vercel Environment Variables (matching your Neon connection string).
3. Deploy.

### GitHub Actions (Daily Automation)
Set the following repository secrets under **Settings -> Secrets and variables -> Actions**:
- `DATABASE_URL`
- `GROQ_API_KEY`
- `MY_EMAIL`
- `APP_PASSWORD`
- Optional: `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (if using a verified custom domain on Resend)

The workflow in `.github/workflows/daily_digest.yml` runs daily at **15:30 UTC (9:00 PM IST)** and can also be triggered manually via **Actions -> Daily AI News Aggregator & Emailer -> Run workflow**.

---

## License

MIT
