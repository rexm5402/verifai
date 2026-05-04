# VerifAI — LLM Hallucination Detector

> Paste any AI-generated text and instantly see which sentences are trustworthy — and which aren't.

![Python](https://img.shields.io/badge/Python-3.11-blue?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green?style=flat-square)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)
![Claude API](https://img.shields.io/badge/Claude-API-orange?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Compose-blue?style=flat-square)

## The Problem

LLMs generate text that sounds confident but is sometimes completely fabricated. Users have no way to distinguish trustworthy sentences from hallucinations.

## What It Does

VerifAI is a full-stack platform that:

1. **Accepts** any AI-generated text as input
2. **Extracts** every distinct factual claim using the Claude API
3. **Verifies** each claim asynchronously against live web sources (DuckDuckGo)
4. **Scores** confidence using TF-IDF cosine similarity between the claim and retrieved snippets
5. **Displays** color-coded sentences in the UI — green (verified), red (unsupported), yellow (inconclusive)

## Key Engineering Challenge

The first version marked nearly everything as "verified" because it confused *"a relevant source was found"* with *"that source actually confirms the claim."* The confidence calibration was rebuilt twice to enforce this distinction — relevance and confirmation are not the same thing.

## Architecture

```
User Input
    │
    ▼
FastAPI Backend
    ├── Claude API → Claim Extraction (structured JSON)
    ├── DuckDuckGo → Async Web Search (per claim, concurrent)
    ├── TF-IDF Cosine Similarity → Confidence Scoring
    └── Redis → Response Caching (1hr TTL)
    │
    ▼
React Frontend
    └── Sentence-level color coding + side panel with sources
```

## Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, asyncio |
| LLM | Anthropic Claude API (claude-sonnet-4) |
| Web Verification | DuckDuckGo Search (no API key required) |
| Confidence Scoring | scikit-learn TF-IDF cosine similarity |
| Caching | Redis |
| Frontend | React 18, Vite |
| Infrastructure | Docker, Docker Compose |
| Deployment | AWS EC2 / any VPS |

## Running Locally

### Prerequisites
- Docker + Docker Compose
- Anthropic API key

### Setup

```bash
git clone https://github.com/rexm5402/verifai.git
cd verifai
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env
docker compose up --build
```

Open `http://localhost:3000`

### Development (without Docker)

**Backend:**
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
ANTHROPIC_API_KEY=your_key uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## API

### `POST /verify`

```json
// Request
{ "text": "Your AI-generated text here..." }

// Response
{
  "sentences": [
    {
      "text": "The James Webb Space Telescope was launched on December 25, 2021.",
      "index": 0,
      "verdict": "verified",
      "confidence": 0.412,
      "claims": [
        {
          "claim": "James Webb Space Telescope was launched on December 25, 2021",
          "sentence_index": 0,
          "confidence": 0.412,
          "verdict": "verified",
          "sources": ["https://..."]
        }
      ]
    }
  ],
  "total_claims": 5,
  "verified_count": 3,
  "unsupported_count": 1,
  "inconclusive_count": 1
}
```

## Verdict Logic

| Verdict | Confidence Score | Meaning |
|---|---|---|
| ✅ Verified | ≥ 0.25 | Web sources confirm the claim |
| ⚠️ Inconclusive | 0.08 – 0.25 | Some related sources found, weak confirmation |
| ❌ Unsupported | < 0.08 | No corroborating web evidence found |

## Project Structure

```
verifai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI routes
│   │   ├── models.py            # Pydantic schemas
│   │   ├── config.py            # Settings
│   │   └── services/
│   │       ├── claim_extractor.py   # Claude API integration
│   │       ├── web_verifier.py      # DuckDuckGo search
│   │       ├── scorer.py            # TF-IDF confidence scoring
│   │       └── cache.py             # Redis caching
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main UI component
│   │   └── index.css            # Global styles
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

---

Built solo in ~3 weeks. Maps to AI evaluation, safety, full-stack, and LLM infrastructure roles.
