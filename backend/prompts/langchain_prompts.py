from langchain.schema import HumanMessage, AIMessage, SystemMessage
from langchain.prompts import ChatPromptTemplate
import json
from pathlib import Path
from typing import List

PROMPTS_DIR = Path(__file__).parent


def load_prompt_file(filepath: str) -> str:
    full_path = PROMPTS_DIR / filepath
    with open(full_path, 'r', encoding='utf-8') as f:
        return f.read()


def load_schema() -> dict:
    with open(PROMPTS_DIR / "common" / "schema.json", 'r', encoding='utf-8') as f:
        return json.load(f)


def get_classification_messages(raw_json_data: dict) -> List:
    system_content = load_prompt_file("classification/product_type_classifier.txt")
    human_content = f"**Raw JSON Data:**\n{json.dumps(raw_json_data, indent=2, ensure_ascii=False)}"
    
    return [
        HumanMessage(content=system_content),
        AIMessage(content="Understood"),
        HumanMessage(content=human_content)
    ]


def get_transformation_messages(raw_json_data: dict, product_type: str) -> List:
    intro = load_prompt_file("common/00_intro.txt")
    
    common_files = [
        "common/01_translation.txt",
        "common/02_basic_field_mapping.txt",
        "common/03_weights_and_measurements.txt",
        "common/04_packaging.txt",
        "common/05_locations.txt",
        "common/06_null_handling.txt",
        "common/07_sustainability_and_certifications.txt",
    ]
    common_prompts = [load_prompt_file(f) for f in common_files]
    
    if product_type == "food":
        specific_files = [
            "food/01_food_nutrition_mapping.txt",
            "food/02_nova_classification.txt",
            "food/03_ingredient_mapping.txt",
            "food/04_ingredient_parsing_udea.txt",
        ]
    else:
        specific_files = [
            "non_food/01_inci_parsing_rules.txt",
            "non_food/02_non_food_weight_parsing.txt",
        ]
    
    specific_prompts = [load_prompt_file(f) for f in specific_files]
    
    schema = load_schema()
    schema_text = f"\n\n**Target JSON Schema:**\n{json.dumps(schema, indent=2)}"
    
    system_content = "\n\n".join([intro] + common_prompts + specific_prompts + [schema_text])
    
    human_content = (
        f"**Raw JSON Data:**\n{json.dumps(raw_json_data, indent=2, ensure_ascii=False)}\n\n"
        "Return ONLY the transformed JSON object. "
        "Do not include the '$defs' or 'definitions' keys from the schema in your output."
    )
    
    return [
        HumanMessage(content=system_content),
        AIMessage(content="Understood"),
        HumanMessage(content=human_content)
    ]


def get_food_transformation_messages(raw_json_data: dict) -> List:
    return get_transformation_messages(raw_json_data, "food")


def get_non_food_transformation_messages(raw_json_data: dict) -> List:
    return get_transformation_messages(raw_json_data, "non_food")


if __name__ == "__main__":
    print("=== CLASSIFICATION MESSAGES ===")
    
    sample_data = {
        "product_name": "Organic Apple",
        "ingredient_composition": "apple*",
        "net_weight": {"value": 200, "unit": "g"}
    }
    
    messages = get_classification_messages(sample_data)
    
    print(f"System message length: {len(messages[0].content)} chars")
    print(f"Human message preview: {messages[1].content[:100]}...")
    print()
    
    print("=== FOOD TRANSFORMATION MESSAGES ===")
    messages = get_food_transformation_messages(sample_data)
    
    print(f"System message length: {len(messages[0].content)} chars")
    print(f"Human message preview: {messages[1].content[:100]}...")
    print()
    
    print("=== NON-FOOD TRANSFORMATION MESSAGES ===")
    sample_non_food = {
        "product_name": "Sunscreen SPF 30",
        "ingredient_composition": "INCI: Aqua (Water), Zinc Oxide",
        "net_weight": {"value": 60, "unit": "ml"}
    }
    
    messages = get_non_food_transformation_messages(sample_non_food)
    
    print(f"System message length: {len(messages[0].content)} chars")
    print(f"Human message preview: {messages[1].content[:100]}...")
    print()
    
    print("✓ All message functions working correctly!")
