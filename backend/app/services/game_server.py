import asyncio
import logging
import random
import string
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional


@dataclass
class Player:
    sid: str
    player_id: str
    username: str
    user_id: Optional[int] = None
    is_authenticated: bool = False
    position: Dict[str, float] = field(default_factory=lambda: {"x": 0.0, "y": 0.0, "z": 0.0})
    rotation: Dict[str, float] = field(default_factory=lambda: {"x": 0.0, "y": 0.0, "z": 0.0})
    health: int = 100
    shield: int = 0
    is_alive: bool = True
    kills: int = 0
    joined_at: datetime = field(default_factory=datetime.utcnow)

    def to_dict(self) -> dict:
        return {
            "sid": self.sid,
            "player_id": self.player_id,
            "user_id": self.user_id,
            "is_authenticated": self.is_authenticated,
            "username": self.username,
            "position": self.position,
            "rotation": self.rotation,
            "health": self.health,
            "shield": self.shield,
            "is_alive": self.is_alive,
            "kills": self.kills,
            "joined_at": self.joined_at.isoformat(),
        }


@dataclass
class Room:
    room_id: str
    room_code: str
    host_sid: str
    players: Dict[str, Player] = field(default_factory=dict)
    max_players: int = 100
    state: str = "lobby"
    created_at: datetime = field(default_factory=datetime.utcnow)
    started_at: Optional[datetime] = None
    owner_user_id: Optional[int] = None
    is_private: bool = False
    allowed_users: List[int] = field(default_factory=list)

    def is_full(self) -> bool:
        return len(self.players) >= self.max_players

    def get_player_count(self) -> int:
        return len(self.players)

    def to_dict(self) -> dict:
        return {
            "room_id": self.room_id,
            "room_code": self.room_code,
            "host_sid": self.host_sid,
            "players": [p.to_dict() for p in self.players.values()],
            "max_players": self.max_players,
            "state": self.state,
            "created_at": self.created_at.isoformat(),
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "owner_user_id": self.owner_user_id,
            "is_private": self.is_private,
        }


class GameServer:
    def __init__(self, sio):
        self.sio = sio
        self.rooms: Dict[str, Room] = {}
        self.player_to_room: Dict[str, str] = {}
        self.logger = logging.getLogger("app.services.game_server")

    async def create_room(self, sid: str, player_data: dict, max_players: int = 100) -> dict:
        try:
            if not self._validate_player_data(player_data):
                return {"success": False, "message": "Invalid player data"}

            room_code = self._generate_room_code()
            room_id = str(uuid.uuid4())

            user_id = player_data.get("user_id")
            player = Player(
                sid=sid,
                player_id=player_data.get("player_id", str(uuid.uuid4())),
                user_id=user_id,
                is_authenticated=(user_id is not None),
                username=player_data.get("username", "Player"),
                position=player_data.get("position", {"x": 0, "y": 0, "z": 0}),
                rotation=player_data.get("rotation", {"x": 0, "y": 0, "z": 0}),
            )

            room = Room(room_id=room_id, room_code=room_code, host_sid=sid, max_players=max_players, owner_user_id=user_id)
            room.players[sid] = player

            self.rooms[room_code] = room
            self.player_to_room[sid] = room_code

            # Add to socketio room
            await self.sio.enter_room(sid, room_code)

            self.logger.info("Room %s created by %s", room_code, player.username)
            return {"success": True, "room_code": room_code, "room": room.to_dict()}
        except Exception as e:
            self.logger.exception("Error creating room: %s", e)
            return {"success": False, "message": "Internal error creating room"}

    async def join_room(self, sid: str, room_code: str, player_data: dict) -> dict:
        try:
            if room_code not in self.rooms:
                return {"success": False, "message": "Room not found"}

            room = self.rooms[room_code]
            if room.is_full():
                return {"success": False, "message": "Room is full"}
            if room.state != "lobby":
                return {"success": False, "message": "Game already started"}

            if not self._validate_player_data(player_data):
                return {"success": False, "message": "Invalid player data"}

            user_id = player_data.get("user_id")
            # prevent same authenticated user from joining twice
            if user_id is not None:
                for p in room.players.values():
                    if p.user_id == user_id:
                        return {"success": False, "message": "User already in this room"}

            player = Player(
                sid=sid,
                player_id=player_data.get("player_id", str(uuid.uuid4())),
                user_id=user_id,
                is_authenticated=(user_id is not None),
                username=player_data.get("username", "Player"),
                position=player_data.get("position", {"x": 0, "y": 0, "z": 0}),
                rotation=player_data.get("rotation", {"x": 0, "y": 0, "z": 0}),
            )

            room.players[sid] = player
            self.player_to_room[sid] = room_code
            await self.sio.enter_room(sid, room_code)

            # Notify others in the room
            await self.sio.emit('player_joined', {'player': player.to_dict()}, room=room_code, skip_sid=sid)

            self.logger.info("%s joined room %s", player.username, room_code)
            return {"success": True, "room": room.to_dict()}
        except Exception as e:
            self.logger.exception("Error joining room: %s", e)
            return {"success": False, "message": "Internal error joining room"}

    async def leave_room(self, sid: str, room_code: str):
        try:
            if room_code not in self.rooms:
                self.logger.warning("leave_room: room %s not found", room_code)
                return

            room = self.rooms[room_code]
            player = room.players.get(sid)
            if player:
                del room.players[sid]
                self.player_to_room.pop(sid, None)
                await self.sio.leave_room(sid, room_code)
                await self.sio.emit('player_left', {'player_id': player.player_id}, room=room_code)
                self.logger.info("%s left room %s", player.username, room_code)

            # If room empty, delete it
            if room.get_player_count() == 0:
                del self.rooms[room_code]
                self.logger.info("Room %s deleted (empty)", room_code)
            else:
                # If host left, assign new host
                if room.host_sid == sid:
                    new_host_sid = next(iter(room.players.keys()))
                    room.host_sid = new_host_sid
                    self.logger.info("Host of room %s changed to %s", room_code, new_host_sid)
        except Exception as e:
            self.logger.exception("Error leaving room: %s", e)

    async def handle_disconnect(self, sid: str):
        try:
            if sid not in self.player_to_room:
                return
            room_code = self.player_to_room.get(sid)
            await self.leave_room(sid, room_code)
            self.logger.info("Player %s disconnected and removed from room %s", sid, room_code)
        except Exception as e:
            self.logger.exception("Error handling disconnect: %s", e)

    async def get_player_by_user_id(self, user_id: int):
        for room in self.rooms.values():
            for sid, player in room.players.items():
                if player.user_id == user_id:
                    return sid, player
        return None

    async def update_player_stats_after_game(self, sid: str, game_result: dict):
        # Update DB-backed user stats after a match
        try:
            room_code = self.player_to_room.get(sid)
            if not room_code:
                return
            room = self.rooms.get(room_code)
            player = room.players.get(sid)
            if not player or not player.user_id:
                return
            # import here to avoid circular import
            from app.database import AsyncSessionLocal
            from sqlalchemy.ext.asyncio import AsyncSession
            from sqlalchemy import select
            from app.models.user import User

            async with AsyncSessionLocal() as session:  # type: ignore
                q = await session.execute(select(User).where(User.id == player.user_id))
                user = q.scalar_one_or_none()
                if not user:
                    return
                user.update_stats(game_result)
                session.add(user)
                await session.commit()
        except Exception:
            self.logger.exception("Error updating player stats after game")

    async def broadcast_to_room(self, sid: str, event: str, data: dict):
        try:
            room_code = self.player_to_room.get(sid)
            if not room_code:
                return
            data = dict(data)
            data['sender_sid'] = sid
            await self.sio.emit(event, data, room=room_code, skip_sid=sid)
        except Exception as e:
            self.logger.exception("Error broadcasting to room: %s", e)

    async def update_player_state(self, sid: str, state_data: dict):
        try:
            room_code = self.player_to_room.get(sid)
            if not room_code:
                return
            room = self.rooms.get(room_code)
            player = room.players.get(sid)
            if not player:
                return

            player.position = state_data.get('position', player.position)
            player.rotation = state_data.get('rotation', player.rotation)
            player.health = state_data.get('health', player.health)
            player.shield = state_data.get('shield', player.shield)

            await self.sio.emit('player_state_update', {'player': player.to_dict()}, room=room_code, skip_sid=sid)
        except Exception as e:
            self.logger.exception("Error updating player state: %s", e)

    def get_room(self, room_code: str) -> Optional[Room]:
        return self.rooms.get(room_code)

    def get_player_room(self, sid: str) -> Optional[str]:
        return self.player_to_room.get(sid)

    def get_total_players(self) -> int:
        return sum(room.get_player_count() for room in self.rooms.values())

    async def cleanup(self):
        # Gracefully remove all players and clear rooms
        try:
            for room_code, room in list(self.rooms.items()):
                for sid in list(room.players.keys()):
                    try:
                        await self.sio.leave_room(sid, room_code)
                    except Exception:
                        pass
                del self.rooms[room_code]
            self.player_to_room.clear()
            self.logger.info("GameServer cleanup completed")
        except Exception as e:
            self.logger.exception("Error during cleanup: %s", e)

    def _generate_room_code(self) -> str:
        for _ in range(10):
            code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            if code not in self.rooms:
                return code
        # fallback
        return uuid.uuid4().hex[:6].upper()

    def _validate_player_data(self, player_data: dict) -> bool:
        if not isinstance(player_data, dict):
            return False
        username = player_data.get('username')
        player_id = player_data.get('player_id')
        if not username or not isinstance(username, str):
            return False
        if not player_id:
            return False
        return True
