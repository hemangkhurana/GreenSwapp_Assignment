import os
import logging
from typing import Optional
from dotenv import load_dotenv

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.schema import HumanMessage

load_dotenv()

# Enable LangChain debug logging
logging.getLogger("langchain").setLevel(logging.INFO)
logging.getLogger("langchain").addHandler(logging.FileHandler('logs/langchain.log'))

logger = logging.getLogger(__name__)


class GeminiClient:
    def __init__(self):
        self.api_key: Optional[str] = os.getenv("GEMINI_API_KEY")
        self.model = "gemini-3-pro-preview"
        self.llm = ChatGoogleGenerativeAI(
            model=self.model,
            google_api_key=self.api_key,
            temperature=0.0,
            timeout=180,
            verbose=True
        )
    
    def is_configured(self) -> bool:
        """Only for health check - tests API with hello message"""
        if not self.api_key or self.api_key == "your_gemini_api_key_here":
            return False
        
        try:
            self.llm.invoke([HumanMessage(content="hello")])
            return True
        except Exception as e:
            logger.error(f"API test failed: {e}")
            return False
    
    
    async def generate(self, prompt: str) -> str:
        if not self.llm:
            raise ValueError("Gemini API not configured")
        
        try:
            response = await self.llm.ainvoke([HumanMessage(content=prompt)])
            return response.content
        except Exception as e:
            logger.error(f"Gemini API call failed: {e}")
            raise
