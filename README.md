# 🧪 QA-Pilot (Nova)

> An AI-powered QA automation platform that converts natural-language test scenarios into structured browser test commands — with real-time audit tracking and interactive result visualization.

![TypeScript](https://img.shields.io/badge/TypeScript-51.7%25-3178C6?style=flat-square&logo=typescript)
![Python](https://img.shields.io/badge/Python-42%25-3776AB?style=flat-square&logo=python)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![FastAPI](https://img.shields.io/badge/FastAPI-async-009688?style=flat-square&logo=fastapi)
![AWS Bedrock](https://img.shields.io/badge/AWS-Bedrock%20Nova-FF9900?style=flat-square&logo=amazon-aws)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth-3ECF8E?style=flat-square&logo=supabase)

---

## ✨ Features

- 🤖 **Natural Language → Browser Commands** — Describe a test in plain English; Bedrock Nova parses it into structured automation steps
- 🔍 **Hybrid Audit Engine** — Fast JavaScript DOM checks (ARIA, alt text, labels) combined with selective AI vision analysis (contrast, layout)
- ⚡ **Persistent Browser Instance** — Single Chromium instance reused across audits, eliminating ~2–3s cold-start overhead per request
- 📡 **Real-Time Live Updates** — Incremental Supabase writes push audit logs, status, and issues to the frontend continuously
- 🔐 **Supabase Auth** — Secure login with protected routes and session management
- 📊 **Interactive Dashboard** — Live audit progress, result visualization with Recharts, and 3D renders via Three.js + React Three Fiber
- 🚫 **Smart Noise Filtering** — Third-party domains (Google Analytics, Stripe, etc.) filtered early to suppress false positives

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| Next.js 16 + React 19 (TypeScript) | Server/client rendering framework |
| Tailwind CSS 4 | Utility-first styling |
| Three.js + React Three Fiber | 3D visualizations |
| Framer Motion | Smooth UI animations |
| Radix UI | Accessible component primitives |
| Recharts | Data visualization & charts |
| Supabase JS Client | Real-time database sync |
| Axios | HTTP client |

### Backend
| Technology | Purpose |
|---|---|
| FastAPI | Async Python API framework |
| Playwright | Headless browser automation |
| Amazon Bedrock (Nova) | LLM-powered prompt parsing |
| Nova Act | AI vision-based browser interaction |
| Supabase | PostgreSQL database + auth + realtime |
| Pydantic | Data validation & serialization |
| ThreadPoolExecutor | Concurrent async task handling |

---

## ⚙️ Performance Optimizations

1. **Persistent Browser Instance** — Chromium reused across audits instead of launching per request (~2–3s saved per audit)
2. **ThreadPoolExecutor** (`max_workers=2`) — Limits concurrent blocking operations to prevent resource exhaustion
3. **Hybrid Audit Strategy** — Fast JS checks first, AI vision only where needed — not on every element
4. **Smart Timeout Handling** — `networkidle` with `domcontentloaded` fallback to avoid indefinite waits
5. **Third-Party Domain Filtering** — Unfixable 3rd-party scripts ignored early to reduce false-positive noise
6. **Memory Optimization** — Chromium launched with `--disable-dev-shm-usage` for limited dev environments
7. **Deterministic AI Parsing** — Bedrock calls use `temperature=0.0` for consistent, reproducible results
8. **Early Pydantic Validation** — `HttpUrl` format enforced at API boundary before any processing
9. **Incremental Logging** — Audit progress saved to Supabase continuously so frontend always reflects live state
10. **FastAPI Lifespan Manager** — Async context ensures clean browser setup/teardown without blocking

---

## 🚀 Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- AWS account with Bedrock Nova access
- Supabase project

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
playwright install chromium
```

Create a `.env` file in `/backend`:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
AWS_REGION=us-east-1
```

Run the server:
```bash
uvicorn main:app --reload
```

### Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file in `/frontend`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Run the dev server:
```bash
npm run dev
```

---

## 📁 Project Structure

```
nova/
├── backend/
│   ├── main.py              # FastAPI app + lifespan manager
│   ├── audit.py             # Hybrid audit engine
│   ├── bedrock.py           # Amazon Bedrock Nova integration
│   └── requirements.txt
├── frontend/
│   ├── app/                 # Next.js app router
│   ├── components/          # UI components (dashboard, results, auth)
│   └── lib/                 # Supabase client, API helpers
└── .gitignore
```

---

## 👩‍💻 Author

**Nabiha Masroor**
- GitHub: [@Nabihamasroor](https://github.com/Nabihamasroor)
- LinkedIn: [linkedin.com/in/nabihamasroor](https://linkedin.com/in/nabihamasroor)
- Email: nabihamasroor8@gmail.com

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
