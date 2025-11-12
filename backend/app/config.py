from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    """Application settings loaded from environment or .env file.

    Attributes:
        DATABASE_URL: Database connection URL (aiosqlite)
        SECRET_KEY: Secret key used for JWT and other secrets
        JWT_ALGORITHM: Algorithm used for JWT (default HS256)
        JWT_EXPIRATION_MINUTES: Token expiration in minutes
        CORS_ORIGINS: Comma-separated origins allowed for CORS
        HOST: Server host
        PORT: Server port
        DEBUG: Debug mode flag
        MAX_PLAYERS_PER_ROOM: Maximum players per game room
        STORM_DAMAGE_PER_SECOND: Damage dealt by storm per second
    """

    DATABASE_URL: str
    SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 1440
    CORS_ORIGINS: str
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True
    MAX_PLAYERS_PER_ROOM: int = 100
    STORM_DAMAGE_PER_SECOND: int = 5

    # Tell pydantic-settings to read from .env by default
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)

    @property
    def cors_origins_list(self) -> List[str]:
        """Convert comma-separated CORS_ORIGINS to a list of origins."""
        if not self.CORS_ORIGINS:
            return []
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()
