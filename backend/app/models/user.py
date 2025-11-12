from datetime import datetime
from typing import Any, Dict

from sqlalchemy import Column, Integer, String, DateTime, JSON, Boolean

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    is_guest = Column(Boolean, default=False)
    stats = Column(JSON, default=lambda: {"total_games": 0, "wins": 0, "kills": 0, "deaths": 0, "playtime_seconds": 0})
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "is_guest": bool(self.is_guest),
            "stats": self.stats or {},
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "last_login": self.last_login.isoformat() if self.last_login else None,
        }

    def update_stats(self, game_result: dict) -> None:
        # game_result: {"won": bool, "kills": int, "playtime": int}
        if not self.stats:
            self.stats = {"total_games": 0, "wins": 0, "kills": 0, "deaths": 0, "playtime_seconds": 0}
        self.stats["total_games"] = self.stats.get("total_games", 0) + 1
        if game_result.get("won"):
            self.stats["wins"] = self.stats.get("wins", 0) + 1
        self.stats["kills"] = self.stats.get("kills", 0) + game_result.get("kills", 0)
        self.stats["playtime_seconds"] = self.stats.get("playtime_seconds", 0) + game_result.get("playtime", 0)

    def update_last_login(self) -> None:
        self.last_login = datetime.utcnow()
