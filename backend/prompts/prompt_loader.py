import json
from pathlib import Path

PROMPTS_DIR = Path(__file__).parent


def load_prompt_file(filepath: str) -> str:
    full_path = PROMPTS_DIR / filepath
    with open(full_path, 'r', encoding='utf-8') as f:
        return f.read()


def load_schema() -> dict:
    with open(PROMPTS_DIR / "common" / "schema.json", 'r', encoding='utf-8') as f:
        return json.load(f)


def get_classification_prompt() -> str:
    return load_prompt_file("classification/product_type_classifier.txt")


def get_common_prompts() -> str:
    common_files = [
        "common/00_intro.txt",
        "common/01_translation.txt",
        "common/02_basic_field_mapping.txt",
        "common/03_weights_and_measurements.txt",
        "common/04_packaging.txt",
        "common/05_locations.txt",
        "common/06_null_handling.txt",
        "common/07_sustainability_and_certifications.txt",
    ]
    
    prompts = []
    for file in common_files:
        prompts.append(load_prompt_file(file))
    
    return "\n\n".join(prompts)


def get_food_prompts() -> str:
    food_files = [
        "food/01_food_nutrition_mapping.txt",
        "food/02_nova_classification.txt",
        "food/03_ingredient_mapping.txt",
        "food/04_ingredient_parsing_udea.txt",
    ]
    
    prompts = []
    for file in food_files:
        prompts.append(load_prompt_file(file))
    
    return "\n\n".join(prompts)


def get_non_food_prompts() -> str:
    non_food_files = [
        "non_food/01_inci_parsing_rules.txt",
        "non_food/02_non_food_weight_parsing.txt",
    ]
    
    prompts = []
    for file in non_food_files:
        prompts.append(load_prompt_file(file))
    
    return "\n\n".join(prompts)


def get_complete_system_prompt(product_type: str, include_schema: bool = True) -> str:
    common = get_common_prompts()
    
    if product_type == "food":
        specific = get_food_prompts()
    else:
        specific = get_non_food_prompts()
    
    parts = [common, specific]
    
    if include_schema:
        schema = load_schema()
        schema_text = f"\n\n**Target JSON Schema:**\n{json.dumps(schema, indent=2)}"
        parts.append(schema_text)
    
    return "\n\n".join(parts)


def get_user_prompt_template() -> str:
    return (
        "**Raw JSON Data:**\n"
        "<<INSERT_RAW_JSON_DATA_HERE>>\n\n"
        "Return ONLY the transformed JSON object. "
        "Do not include the '$defs' or 'definitions' keys from the schema in your output."
    )


def format_user_prompt(raw_json_data: dict) -> str:
    template = get_user_prompt_template()
    json_str = json.dumps(raw_json_data, indent=2, ensure_ascii=False)
    return template.replace("<<INSERT_RAW_JSON_DATA_HERE>>", json_str)


if __name__ == "__main__":
    print("=== CLASSIFICATION PROMPT ===")
    print(get_classification_prompt())
    print("\n" + "="*50 + "\n")
    
    print("=== FOOD PRODUCT SYSTEM PROMPT (first 500 chars) ===")
    food_prompt = get_complete_system_prompt("food", include_schema=False)
    print(food_prompt[:500] + "...")
    print(f"\nTotal length: {len(food_prompt)} characters")
    print("\n" + "="*50 + "\n")
    
    print("=== NON-FOOD PRODUCT SYSTEM PROMPT (first 500 chars) ===")
    non_food_prompt = get_complete_system_prompt("non_food", include_schema=False)
    print(non_food_prompt[:500] + "...")
    print(f"\nTotal length: {len(non_food_prompt)} characters")
