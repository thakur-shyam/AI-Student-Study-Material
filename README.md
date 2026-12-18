# AI Student Study Material (`studymate-ai`)

An intelligent AI-powered Student Study Material Platform built with **Next.js (App Router)**, **FastAPI**, **PostgreSQL + pgvector**, **Clerk Auth (with Google OAuth)**, **Groq**, and **Gemini**.

## Project Structure

- `frontend/` — Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui-style components, Clerk Auth, Lucide icons.
- `backend/` — FastAPI, SQLAlchemy 2.0, Pydantic v2, PostgreSQL + pgvector, modular AI & PDF/RAG services.
- `docs/` — Architecture and setup documentation (including Clerk + Google Cloud OAuth setup).

## Quick Start (Phase 1: Foundation)

### 1. Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```
