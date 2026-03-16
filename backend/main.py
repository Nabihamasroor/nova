from concurrent.futures import ThreadPoolExecutor
import asyncio
import os
import uuid
import logging
from datetime import datetime
from typing import Dict, List, Optional
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl, field_validator
from dotenv import load_dotenv

load_dotenv()

# Import your real audit function
from accessibility_auditor import perform_accessibility_audit, run_audit_in_thread
from supabase_client import supabase

# Thread pool for running blocking Playwright/NovaAct code
executor = ThreadPoolExecutor(max_workers=2)

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler()]
)
logger = logging.getLogger(__name__)


# Lifespan (startup/shutdown)
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("=" * 60)
    logger.info("🚀 NovaAccess Auditor API started")
    logger.info("Docs: http://localhost:8000/docs")
    logger.info("Health: http://localhost:8000/api/health")
    logger.info("=" * 60)
    yield
    executor.shutdown(wait=False)
    logger.info("Shutting down NovaAccess Auditor API...")


app = FastAPI(
    title="NovaAccess Auditor API",
    version="1.0.0",
    description="AI-Powered Accessibility & UI Auditor using Amazon Nova Act",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ═══════════════════════════════════════
# Pydantic Models
# ═══════════════════════════════════════

class AuditCreate(BaseModel):
    url: HttpUrl

    @field_validator('url')
    @classmethod
    def url_must_be_http_or_https(cls, v):
        if not str(v).startswith(('http://', 'https://')):
            raise ValueError('URL must start with http:// or https://')
        return v


class AuditResult(BaseModel):
    id: str
    url: str
    status: str
    started_at: str
    completed_at: Optional[str] = None
    logs: List[str] = []
    issues: List[Dict] = []
    total_issues: int = 0
    critical_issues: int = 0
    score: Optional[int] = None
    compliant: bool = False
    error: Optional[str] = None


class SettingsUpdate(BaseModel):
    nova_act_api_key: Optional[str] = None
    supabase_url: Optional[str] = None
    supabase_key: Optional[str] = None


# ═══════════════════════════════════════
# Helpers
# ═══════════════════════════════════════

def update_env_file(updates: dict):
    """Write updated key=value pairs to .env file"""
    env_path = Path(__file__).parent / ".env"
    existing = {}
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                existing[k.strip()] = v.strip()
    existing.update(updates)
    lines = [f"{k}={v}" for k, v in existing.items()]
    env_path.write_text("\n".join(lines) + "\n")
    logger.info(f"Updated .env with keys: {list(updates.keys())}")


def mask_key(key: str) -> str:
    """Show first 12 + last 4 chars of a key"""
    if not key:
        return None
    if len(key) <= 16:
        return key
    return key[:12] + "..." + key[-4:]


# ═══════════════════════════════════════
# General Endpoints
# ═══════════════════════════════════════

@app.get("/")
async def root():
    return {
        "message": "NovaAccess Auditor API",
        "version": "1.0.0",
        "status": "online",
        "powered_by": "Amazon Nova Act & Multimodal Vision",
    }


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
    }


@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = datetime.now()
    response = await call_next(request)
    process_time = (datetime.now() - start_time).total_seconds() * 1000
    response.headers["X-Process-Time-ms"] = f"{process_time:.2f}"
    return response


# ═══════════════════════════════════════
# Settings Endpoints
# ═══════════════════════════════════════

@app.get("/api/settings/status")
async def get_settings_status():
    """Return current connection status and masked key previews"""
    nova_key     = os.getenv("NOVA_ACT_API_KEY", "")
    supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")
    supabase_key = os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY", "")

    # Test Supabase live connection
    supabase_status = "disconnected"
    if supabase_url and supabase_key:
        try:
            supabase.table("audits").select("id").limit(1).execute()
            supabase_status = "connected"
        except Exception as e:
            logger.warning(f"Supabase connection test failed: {e}")
            supabase_status = "error"

    return {
        "nova_act": {
            "status":      "connected" if nova_key else "disconnected",
            "key_set":     bool(nova_key),
            "key_preview": mask_key(nova_key),
        },
        "supabase": {
            "status":      supabase_status,
            "url_set":     bool(supabase_url),
            "url_preview": supabase_url or None,
            "key_preview": mask_key(supabase_key),
        },
    }


@app.post("/api/settings")
async def save_settings(settings: SettingsUpdate):
    """Save API keys to .env and apply immediately to running process"""
    updates = {}

    if settings.nova_act_api_key:
        updates["NOVA_ACT_API_KEY"] = settings.nova_act_api_key
        os.environ["NOVA_ACT_API_KEY"] = settings.nova_act_api_key
        logger.info("Nova Act API key updated")

    if settings.supabase_url:
        updates["NEXT_PUBLIC_SUPABASE_URL"] = settings.supabase_url
        os.environ["NEXT_PUBLIC_SUPABASE_URL"] = settings.supabase_url
        logger.info("Supabase URL updated")

    if settings.supabase_key:
        updates["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY"] = settings.supabase_key
        os.environ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY"] = settings.supabase_key
        logger.info("Supabase key updated")

    if updates:
        update_env_file(updates)

    # Test Supabase connection after update
    supabase_status = "disconnected"
    supabase_error = None
    if os.getenv("NEXT_PUBLIC_SUPABASE_URL"):
        try:
            supabase.table("audits").select("id").limit(1).execute()
            supabase_status = "connected"
        except Exception as e:
            supabase_status = "error"
            supabase_error = str(e)

    nova_status = "connected" if os.getenv("NOVA_ACT_API_KEY") else "disconnected"

    return {
        "saved":          True,
        "nova_act":       nova_status,
        "supabase":       supabase_status,
        "supabase_error": supabase_error,
    }


# ═══════════════════════════════════════
# Audit Endpoints
# ═══════════════════════════════════════

@app.post("/api/accessibility-audit", response_model=AuditResult)
async def create_accessibility_audit(
    audit_data: AuditCreate = Form(...)
):
    audit_id = str(uuid.uuid4())

    audit = {
        "id":              audit_id,
        "url":             str(audit_data.url),
        "status":          "running",
        "started_at":      datetime.utcnow().isoformat(),
        "completed_at":    None,
        "logs":            [f"Audit started for {audit_data.url}"],
        "issues":          [],
        "total_issues":    0,
        "critical_issues": 0,
        "score":           None,
        "compliant":       False,
        "error":           None
    }

    supabase.table("audits").insert(audit).execute()
    logger.info(f"New audit inserted into Supabase: {audit_id}")

    loop = asyncio.get_event_loop()
    loop.run_in_executor(
        executor,
        run_audit_in_thread, audit_id, str(audit_data.url)
    )

    return audit


@app.get("/api/accessibility-audit/{audit_id}", response_model=AuditResult)
async def get_accessibility_audit(audit_id: str):
    response = supabase.table("audits")\
        .select("*")\
        .eq("id", audit_id)\
        .single()\
        .execute()

    if not response.data:
        raise HTTPException(status_code=404, detail="Audit not found")

    return response.data


@app.get("/api/accessibility-audits")
async def list_accessibility_audits(limit: int = 20):
    response = supabase.table("audits")\
        .select("*")\
        .order("started_at", desc=True)\
        .limit(limit)\
        .execute()
    return response.data


@app.delete("/api/accessibility-audit/{audit_id}")
async def delete_accessibility_audit(audit_id: str):
    check = supabase.table("audits")\
        .select("id")\
        .eq("id", audit_id)\
        .execute()

    if not check.data:
        raise HTTPException(status_code=404, detail="Audit not found")

    supabase.table("audits")\
        .delete()\
        .eq("id", audit_id)\
        .execute()

    logger.info(f"Audit {audit_id} deleted")
    return {"message": "Audit deleted successfully"}


@app.get("/api/analytics")
async def get_analytics():
    response = supabase.table("audits").select("status, score, compliant").execute()
    audits = response.data or []

    total     = len(audits)
    completed = len([a for a in audits if a["status"] in ("completed", "passed")])
    failed    = len([a for a in audits if a["status"] == "failed"])
    compliant = len([a for a in audits if a.get("compliant")])

    scores    = [a["score"] for a in audits if a.get("score") is not None]
    avg_score = sum(scores) / len(scores) if scores else 0

    return {
        "total_audits":    total,
        "completed":       completed,
        "failed":          failed,
        "compliant":       compliant,
        "avg_score":       round(avg_score, 1),
        "compliance_rate": round((compliant / completed * 100), 1) if completed > 0 else 0,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,
        log_level="info",
    )