import json
import time
import logging
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List
import asyncio
import sys

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.gemini_client import GeminiClient
from app.consistency_checker import calculate_consistency

sys.path.insert(0, str(Path(__file__).parent.parent))
from prompts.langchain_prompts import (
    get_classification_messages,
    get_food_transformation_messages,
    get_non_food_transformation_messages
)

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


async def classify_product_type(data: Dict[str, Any]) -> bool:
    try:
        messages = get_classification_messages(data)
        response = await gemini_client.generate_with_messages(messages)
        
        cleaned = response.strip().lower()
        return cleaned == "true"
    except Exception as e:
        logger.warning(f"Classification failed, defaulting to food: {e}")
        return True


async def transform_with_modular_prompts(data: Dict[str, Any]) -> str:
    is_food = await classify_product_type(data)
    logger.info(f"Product classified as: {'FOOD' if is_food else 'NON-FOOD'}")
    
    if is_food:
        messages = get_food_transformation_messages(data)
    else:
        messages = get_non_food_transformation_messages(data)
    
    response = await gemini_client.generate_with_messages(messages)
    
    cleaned = response.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    if cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    cleaned = cleaned.strip()
    
    return cleaned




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
        
        runs = []
        outputs = []

        tasks = [
            # run_one_original(i, request.data)
            run_one_modular(i, request.data)
            for i in range(request.num_runs)
        ]
        
        runs = await asyncio.gather(*tasks)
        outputs = [r.output for r in runs]
        
        consistency = await calculate_consistency(outputs)
        avg_time = int(sum(r.execution_time_ms for r in runs) / len(runs))
        
        logger.info(f"Completed: consistency={consistency['score']}")
        
        return RunResponse(
            runs=runs,
            metadata={
                "total_runs": request.num_runs,
                "consistency": consistency,
                "avg_execution_time_ms": avg_time
            }
        )
        
    except Exception as e:
        logger.error(f"Request failed: {e}", exc_info=True)
        raise HTTPException(500, f"Failed: {str(e)}")


async def run_one_original(i, data):
    start = time.time()
    
    prompt_template = load_prompt()
    full_prompt = inject_data(prompt_template, data)
    output = await gemini_client.generate(full_prompt)
    
    exec_time = int((time.time() - start) * 1000)

    return RunResult(
        run_id=i + 1,
        output=output,
        timestamp=datetime.now().isoformat(),
        execution_time_ms=exec_time
    )


async def run_one_modular(i, data):
    start = time.time()
    
    output = await transform_with_modular_prompts(data)
    
    exec_time = int((time.time() - start) * 1000)

    return RunResult(
        run_id=i + 1,
        output=output,
        timestamp=datetime.now().isoformat(),
        execution_time_ms=exec_time
    )