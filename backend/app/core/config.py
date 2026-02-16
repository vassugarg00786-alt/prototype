from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", case_sensitive=True, extra="ignore")

    app_name: str = Field(default="Vibe API", validation_alias="APP_NAME")
    env: str = Field(default="dev", validation_alias="ENV")
    debug: bool = Field(default=True, validation_alias="APP_DEBUG")
    api_v1_prefix: str = Field(default="/api/v1", validation_alias="API_V1_PREFIX")
    cors_origins: str = Field(default="http://localhost:3000", validation_alias="CORS_ORIGINS")

    database_url: str = Field(default="sqlite:///./vibe.db", validation_alias="DATABASE_URL")
    firebase_credentials_path: str = Field(default="./firebase-service-account.json", validation_alias="FIREBASE_CREDENTIALS_PATH")

    jamendo_api_base: str = Field(default="https://api.jamendo.com/v3.0", validation_alias="JAMENDO_API_BASE")
    jamendo_client_id: str = Field(default="replace_me", validation_alias="JAMENDO_CLIENT_ID")


settings = Settings()
