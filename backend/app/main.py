import json
import time
import logging
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.gemini_client import GeminiClient

Path("logs").mkdir(exist_ok=True)
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('logs/app.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

app = FastAPI(title="GreenSwapp AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

gemini_client = GeminiClient()


class RunRequest(BaseModel):
    data: Dict[str, Any] = Field(..., description="Data to inject into prompt")
    num_runs: int = Field(5, ge=1, le=50, description="Number of runs")


class RunResult(BaseModel):
    run_id: int
    output: str
    timestamp: str
    execution_time_ms: int


class RunResponse(BaseModel):
    runs: List[RunResult]
    metadata: Dict[str, Any]


def load_prompt() -> str:
    prompt_path = Path(__file__).parent.parent / "default_prompt.txt"
    try:
        with open(prompt_path, 'r') as f:
            return f.read()
    except Exception as e:
        logger.error(f"Failed to load prompt: {e}")
        raise HTTPException(500, "Failed to load prompt template")


def inject_data(prompt_template: str, data: Dict[str, Any]) -> str:
    json_str = json.dumps(data, indent=2)
    return prompt_template.replace("<<INSERT_RAW_JSON_DATA_HERE>>", json_str)


def calculate_consistency(outputs: List[str]) -> float:
    if len(outputs) <= 1:
        return 1.0
    unique = len(set(outputs))
    return round(1.0 - ((unique - 1) / len(outputs)), 3)


@app.get("/")
def root():
    return {"message": "GreenSwapp AI is running", "version": "1.0.0"}


@app.get("/health")
def health():
    return {"status": "healthy", "gemini_configured": gemini_client.is_configured()}


@app.post("/api/run/default", response_model=RunResponse)
async def run_default_prompt(request: RunRequest):
    try:
        logger.info(f"Starting run: num_runs={request.num_runs}")
        
        prompt_template = load_prompt()
        full_prompt = inject_data(prompt_template, request.data)
        
        runs = []
        outputs = []
        
        for i in range(request.num_runs):
            start = time.time()
            output = await gemini_client.generate(full_prompt)
            exec_time = int((time.time() - start) * 1000)
            
            runs.append(RunResult(
                run_id=i + 1,
                output=output,
                timestamp=datetime.now().isoformat(),
                execution_time_ms=exec_time
            ))
            outputs.append(output)
        
        unique_count = len(set(outputs))
        consistency_score = calculate_consistency(outputs)
        avg_time = int(sum(r.execution_time_ms for r in runs) / len(runs))
        
        logger.info(f"Completed: unique={unique_count}/{request.num_runs}, consistency={consistency_score}")
        
        return RunResponse(
            runs=runs,
            metadata={
                "total_runs": request.num_runs,
                "unique_outputs": unique_count,
                "consistency_score": consistency_score,
                "avg_execution_time_ms": avg_time
            }
        )
        
    except Exception as e:
        logger.error(f"Request failed: {e}", exc_info=True)
        raise HTTPException(500, f"Failed: {str(e)}")
