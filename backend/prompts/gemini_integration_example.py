import sys
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.gemini_client import GeminiClient
from prompts.langchain_prompts import (
    get_classification_messages,
    get_food_transformation_messages,
    get_non_food_transformation_messages
)


def classify_product(raw_data: dict, gemini_client: GeminiClient) -> bool:
    messages = get_classification_messages(raw_data)
    
    system_prompt = messages[0].content
    user_prompt = messages[1].content
    
    response = gemini_client.generate_content(
        user_prompt=user_prompt,
        system_prompt=system_prompt
    )
    
    try:
        result = json.loads(response)
        return result.get("is_food_product", True)
    except json.JSONDecodeError:
        print(f"Warning: Could not parse classification response: {response}")
        return True


def transform_product(raw_data: dict, is_food_product: bool, gemini_client: GeminiClient) -> dict:
    if is_food_product:
        messages = get_food_transformation_messages(raw_data)
        print("Using FOOD transformation prompts")
    else:
        messages = get_non_food_transformation_messages(raw_data)
        print("Using NON-FOOD transformation prompts")
    
    system_prompt = messages[0].content
    user_prompt = messages[1].content
    
    response = gemini_client.generate_content(
        user_prompt=user_prompt,
        system_prompt=system_prompt
    )
    
    try:
        return json.loads(response)
    except json.JSONDecodeError:
        print(f"Warning: Could not parse transformation response")
        return {"error": "Failed to parse response", "raw_response": response}


def process_product_pipeline(raw_data: dict) -> dict:
    gemini_client = GeminiClient()
    
    print("=" * 60)
    print("STEP 1: CLASSIFICATION")
    print("=" * 60)
    
    is_food_product = classify_product(raw_data, gemini_client)
    print(f"Product classified as: {'FOOD' if is_food_product else 'NON-FOOD'}")
    print()
    
    print("=" * 60)
    print("STEP 2: TRANSFORMATION")
    print("=" * 60)
    
    transformed_data = transform_product(raw_data, is_food_product, gemini_client)
    print("Transformation complete!")
    print()
    
    return transformed_data


if __name__ == "__main__":
    print("\n" + "="*60)
    print("EXAMPLE 1: FOOD PRODUCT")
    print("="*60 + "\n")
    
    food_data = {
        "product_name": "Organic Apple",
        "brand_name": "Fresh Farms",
        "ingredient_composition": "apple*",
        "net_weight": {"value": 200, "unit": "g"},
        "nutrition_information": {
            "energy_kcal": 52,
            "proteins_g": 0.3,
            "fat_g": 0.2,
            "carbohydrates_g": 14,
            "sugars_g": 10,
            "fiber_g": 2.4
        },
        "location_of_sale": ["Netherlands"],
        "packaging_composition": [
            {"material": "plastic", "weight": {"value": 5, "unit": "g"}}
        ]
    }
    
    try:
        result = process_product_pipeline(food_data)
        print("Result summary:")
        print(f"  - Product name: {result.get('product_name', 'N/A')}")
        print(f"  - Is food product: {result.get('is_food_product', 'N/A')}")
        print(f"  - NOVA: {result.get('nova', 'N/A')}")
        print(f"  - Ingredients count: {len(result.get('ingredient_composition', []))}")
    except Exception as e:
        print(f"Error processing food product: {e}")
    
    print("\n" + "="*60)
    print("EXAMPLE 2: NON-FOOD PRODUCT")
    print("="*60 + "\n")
    
    non_food_data = {
        "product_name": "Sunscreen SPF 30",
        "brand_name": "Sun Protection Co",
        "ingredient_composition": "INCI: Aqua (Water), Zinc Oxide, Caprylic/Capric Triglyceride, Glycerin",
        "net_weight": {"value": 60, "unit": "ml"},
        "location_of_sale": ["Netherlands"],
        "packaging_composition": [
            {"material": "plastic", "weight": {"value": 20, "unit": "g"}}
        ]
    }
    
    try:
        result = process_product_pipeline(non_food_data)
        print("Result summary:")
        print(f"  - Product name: {result.get('product_name', 'N/A')}")
        print(f"  - Is food product: {result.get('is_food_product', 'N/A')}")
        print(f"  - NOVA: {result.get('nova', 'N/A')}")
        print(f"  - Ingredients count: {len(result.get('ingredient_composition', []))}")
    except Exception as e:
        print(f"Error processing non-food product: {e}")
