from pydantic import BaseModel
from typing import List, Optional

class TestCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    scenario: str
    target_url: str

class Test(BaseModel):
    id: str
    name: str
    description: str
    scenario: str
    target_url: str
    created_at: str

class TestRun(BaseModel):
    id: str
    test_id: str
    status: str
    started_at: str
    completed_at: Optional[str] = None
    logs: List[str] = []
    screenshots: List[str] = []  # ← ADD THIS
    error: Optional[str] = None