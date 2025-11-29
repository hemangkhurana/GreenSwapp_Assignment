import json
import os
import numpy as np
from typing import Dict, List, Any, Tuple
from deepdiff import DeepDiff
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from dotenv import load_dotenv

load_dotenv()

# Initialize embeddings once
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


async def batch_semantic_similarity(text_pairs: List[Tuple[str, str]], threshold: float = 0.85) -> List[float]:
    """
    Calculate similarity for multiple text pairs in ONE API call.
    
    Args:
        text_pairs: List of (text1, text2) tuples
        threshold: Similarity threshold
    
    Returns:
        List of similarity scores (same order as input)
    """
    if not embeddings or not text_pairs:
        return [1.0 if t1 == t2 else 0.0 for t1, t2 in text_pairs]
    
    try:
        # Collect all unique texts
        unique_texts = []
        text_to_idx = {}
        
        for t1, t2 in text_pairs:
            for text in [str(t1), str(t2)]:
                if text not in text_to_idx:
                    text_to_idx[text] = len(unique_texts)
                    unique_texts.append(text)
        
        # ONE API CALL for all embeddings
        all_embeddings = await embeddings.aembed_documents(unique_texts)
        
        # Calculate similarities for each pair
        similarities = []
        for t1, t2 in text_pairs:
            idx1 = text_to_idx[str(t1)]
            idx2 = text_to_idx[str(t2)]
            
            emb1 = np.array(all_embeddings[idx1])
            emb2 = np.array(all_embeddings[idx2])
            
            sim = np.dot(emb1, emb2) / (np.linalg.norm(emb1) * np.linalg.norm(emb2))
            similarities.append(float(max(0.0, sim)))
        
        return similarities
        
    except Exception as e:
        # Fallback to exact match
        return [1.0 if t1 == t2 else 0.0 for t1, t2 in text_pairs]


async def smart_diff(obj1: Dict, obj2: Dict, similarity_threshold: float = 0.85) -> Dict:
    """
    Compare two objects with semantic understanding.
    Optimized: Collects all string pairs first, then ONE batch API call.
    """
    # Get structural diff from DeepDiff
    diff = DeepDiff(
        obj1, 
        obj2,
        ignore_order=True,
        significant_digits=2
    )
    print(diff)
    
    if not diff or 'values_changed' not in diff:
        return diff
    
    # Collect all string pairs that need semantic comparison
    string_pairs = []
    string_pair_paths = []
    
    for path, change in diff['values_changed'].items():
        old_val = change['old_value']
        new_val = change['new_value']
        
        # Only check strings
        if isinstance(old_val, str) and isinstance(new_val, str):
            string_pairs.append((old_val, new_val))
            string_pair_paths.append(path)
    
    # Batch semantic similarity check - ONE API CALL
    if string_pairs:
        similarities = await batch_semantic_similarity(string_pairs, similarity_threshold)
        
        # Filter out semantically similar differences
        real_differences = {}
        for path, change in diff['values_changed'].items():
            # Check if this was a string pair we analyzed
            if path in string_pair_paths:
                idx = string_pair_paths.index(path)
                similarity = similarities[idx]
                
                # If NOT similar enough, keep it as a real difference
                if similarity < similarity_threshold:
                    real_differences[path] = change
            else:
                # Non-string differences are always real
                real_differences[path] = change
        
        # Update diff
        if real_differences:
            diff['values_changed'] = real_differences
        else:
            del diff['values_changed']
    
    return diff


def count_differences(diff: Dict) -> int:
    """Count total differences in DeepDiff result"""
    count = 0
    if 'values_changed' in diff:
        count += len(diff['values_changed'])
    if 'type_changes' in diff:
        count += len(diff['type_changes']) * 2
    if 'dictionary_item_added' in diff:
        count += len(diff['dictionary_item_added'])
    if 'dictionary_item_removed' in diff:
        count += len(diff['dictionary_item_removed'])
    if 'iterable_item_added' in diff:
        count += len(diff['iterable_item_added'])
    if 'iterable_item_removed' in diff:
        count += len(diff['iterable_item_removed'])
    return count


def count_total_items(obj) -> int:
    """Count total leaf items in nested structure"""
    if isinstance(obj, dict):
        return sum(count_total_items(v) for v in obj.values())
    elif isinstance(obj, list):
        return sum(count_total_items(item) for item in obj)
    else:
        return 1


async def calculate_consistency(outputs: List[str]) -> Dict[str, Any]:
    """
    Calculate consistency across outputs with semantic understanding.
    Optimized: Minimal LLM calls via batching.
    
    Returns same format as before to maintain frontend compatibility:
    {
        "score": float,
        "min": float,
        "max": float,
        "std": float,
        "comparisons": int
    }
    """
    if len(outputs) <= 1:
        return {"score": 1.0, "comparisons": 0}
    
    # Parse JSON outputs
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
    
    # Compare all pairs (each smart_diff does ONE batch API call)
    scores = []
    
    for i in range(len(parsed)):
        for j in range(i + 1, len(parsed)):
            diff = await smart_diff(parsed[i], parsed[j])
            
            diff_count = count_differences(diff)
            total_items = count_total_items(parsed[i])
            
            score = max(0.0, 1.0 - (diff_count / total_items)) if total_items > 0 else 1.0
            scores.append(score)
    
    # Return same format as before for frontend compatibility
    return {
        "score": round(np.mean(scores), 3),
        "min": round(np.min(scores), 3),
        "max": round(np.max(scores), 3),
        "std": round(np.std(scores), 3),
        "comparisons": len(scores)
    }
