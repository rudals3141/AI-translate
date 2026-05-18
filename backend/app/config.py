from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    database_url: str = "sqlite+aiosqlite:///./translate.db"
    upload_dir: str = "./uploads"
    frontend_url: str = "http://localhost:5173"
    claude_model: str = "claude-sonnet-4-5"

    class Config:
        env_file = ".env"


settings = Settings()
