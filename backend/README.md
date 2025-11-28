# GreenSwapp AI Backend

Simple backend for LLM consistency testing.

## Setup

```bash
# Install dependencies
pip install -r requirements.txt

# Add GEMINI_API_KEY to .env
echo "GEMINI_API_KEY=your_key_here" > .env

# Run server
python run.py
```

## Endpoints

- `GET /` - Root
- `GET /health` - Health check
- `POST /api/run/default` - Run default prompt with data

## Structure

```
app/
├── main.py           # Complete application
└── gemini_client.py  # LangChain Gemini wrapper
```
