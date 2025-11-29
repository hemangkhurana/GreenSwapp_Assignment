import json
import os
import asyncio
import numpy as np
from typing import Dict, List, Any
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from dotenv import load_dotenv

load_dotenv()

embeddings = None
try:
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key and api_key != "your_gemini_api_key_here":
        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/embedding-001",
            google_api_key=api_key
        )
except Exception:
    pass


async def semantic_similarity(text1: str, text2: str) -> float:
    if not embeddings or not text1 or not text2:
        return 1.0 if text1 == text2 else 0.0
    
    try:
        embs = await embeddings.aembed_documents([str(text1), str(text2)])
        emb1, emb2 = np.array(embs[0]), np.array(embs[1])
        return max(0.0, np.dot(emb1, emb2) / (np.linalg.norm(emb1) * np.linalg.norm(emb2)))
    except:
        return 1.0 if text1 == text2 else 0.0


async def compare_ingredients(ing1: List[Dict], ing2: List[Dict]) -> float:
    if not ing1 and not ing2:
        return 1.0
    if not ing1 or not ing2:
        return 0.0
    
    names1 = set(i.get("name", "").lower() for i in ing1)
    names2 = set(i.get("name", "").lower() for i in ing2)
    
    common = len(names1 & names2)
    total = max(len(names1), len(names2))
    
    return common / total if total > 0 else 0.0


async def compare_outputs(output1: Dict, output2: Dict) -> Dict[str, Any]:
    weights = {
        "ingredient_composition": 1.0,
        "product_name": 1.0,
        "is_food_product": 1.0,
        "nova": 1.0,
        "sku_nutrition": 1.0,
        "packaging_composition": 1.0,
        "nova_reasoning": 1.0,
    }
    
    weighted_sum = 0.0
    total_weight = 0.0
    details = {}
    
    semantic_tasks = {}
    for field, weight in weights.items():
        val1 = output1.get(field)
        val2 = output2.get(field)
        
        if field == "ingredient_composition" and val1 and val2:
            semantic_tasks[field] = asyncio.create_task(compare_ingredients(val1, val2))
        elif field in ["product_name", "nova_reasoning"] and val1 and val2:
            semantic_tasks[field] = asyncio.create_task(semantic_similarity(val1, val2))
    
    semantic_results = {}
    if semantic_tasks:
        results = await asyncio.gather(*[task for task in semantic_tasks.values()])
        for field, result in zip(semantic_tasks.keys(), results):
            semantic_results[field] = result
    
    for field, weight in weights.items():
        val1 = output1.get(field)
        val2 = output2.get(field)
        
        if val1 is None and val2 is None:
            score = 1.0
        elif val1 is None or val2 is None:
            score = 0.0
        elif field in semantic_results:
            score = semantic_results[field]
        else:
            score = 1.0 if val1 == val2 else 0.0
        
        weighted_sum += score * weight
        total_weight += weight
        details[field] = round(score, 3)
    
    overall = weighted_sum / total_weight if total_weight > 0 else 0.0
    
    return {
        "score": round(overall, 3),
        "details": details
    }


async def calculate_consistency(outputs: List[str]) -> Dict[str, Any]:
    if len(outputs) <= 1:
        return {"score": 1.0, "comparisons": 0}
    
    parsed = []
    for out in outputs:
        try:
            if "```json" in out:
                out = out.split("```json")[1].split("```")[0].strip()
            parsed.append(json.loads(out))
        except:
            continue
    
    if len(parsed) < 2:
        return {"score": 0.0, "comparisons": 0}
    
    tasks = []
    for i in range(len(parsed)):
        for j in range(i + 1, len(parsed)):
            tasks.append(compare_outputs(parsed[i], parsed[j]))
    
    results = await asyncio.gather(*tasks)
    scores = [r["score"] for r in results]
    
    return {
        "score": round(np.mean(scores), 3),
        "min": round(np.min(scores), 3),
        "max": round(np.max(scores), 3),
        "std": round(np.std(scores), 3),
        "comparisons": len(scores)
    }
