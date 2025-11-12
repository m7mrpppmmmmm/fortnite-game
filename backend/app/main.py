import asyncio
import logging
from typing import Dict

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.services.game_server import GameServer
from app.utils.logger import setup_logger
from app.database import init_db
from app.routes.auth import auth_router
from app.utils.jwt import decode_access_token


logger = setup_logger('app.main')

# Create FastAPI application (will be wrapped by Socket.IO ASGI app)
fastapi_app = FastAPI(
    title="Fortnite-Style Battle Royale API",
    description="Backend server for multiplayer battle royale game",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)


# Configure CORS
fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create Socket.IO server and mount it on the FastAPI app
sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins=settings.cors_origins_list, logger=True, engineio_logger=True)

# Game server instance (manages rooms/players)
game_server = GameServer(sio)


# Socket.IO Events

@sio.event
async def connect(sid, environ, auth):
    logger.info(f"Client connected: sid={sid} auth={auth}")
    # Auth may contain a JWT token under auth['token']
    user_id = None
    username = None
    try:
        token = auth.get('token') if auth else None
        if token:
            payload = decode_access_token(token)
            user_id = payload.user_id
            username = payload.username
            # Save session info for this sid
            await sio.save_session(sid, {"user_id": user_id, "username": username})
            logger.info("Authenticated websocket connection for user_id=%s", user_id)
    except Exception as e:
        logger.warning("WebSocket auth failed: %s", e)

    await sio.emit('connected', {'message': 'Connected to game server', 'sid': sid, 'user_id': user_id, 'username': username}, to=sid)


@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: sid={sid}")
    try:
        await game_server.handle_disconnect(sid)
    except Exception as e:
        logger.exception("Error handling disconnect: %s", e)


@sio.event
async def create_room(sid, data: Dict):
    try:
        player_data = data.get('player_data', {})
        # attach authenticated user_id if available
        try:
            session = await sio.get_session(sid)
            if session and session.get('user_id'):
                player_data['user_id'] = session.get('user_id')
        except Exception:
            pass
        max_players = data.get('max_players', settings.MAX_PLAYERS_PER_ROOM)
        result = await game_server.create_room(sid, player_data, max_players)
        if result.get('success'):
            await sio.emit('room_created', result, to=sid)
        else:
            await sio.emit('error', {'message': result.get('message', 'Failed to create room')}, to=sid)
    except Exception as e:
        logger.exception("create_room error: %s", e)
        await sio.emit('error', {'message': 'Internal server error during create_room'}, to=sid)


@sio.event
async def join_room(sid, data: Dict):
    try:
        room_code = data.get('room_code')
        player_data = data.get('player_data', {})
        try:
            session = await sio.get_session(sid)
            if session and session.get('user_id'):
                player_data['user_id'] = session.get('user_id')
        except Exception:
            pass
        result = await game_server.join_room(sid, room_code, player_data)
        if result.get('success'):
            await sio.emit('room_joined', result, to=sid)
        else:
            await sio.emit('error', {'message': result.get('message', 'Failed to join room')}, to=sid)
    except Exception as e:
        logger.exception("join_room error: %s", e)
        await sio.emit('error', {'message': 'Internal server error during join_room'}, to=sid)


@sio.event
async def leave_room(sid, data: Dict):
    try:
        room_code = data.get('room_code')
        await game_server.leave_room(sid, room_code)
    except Exception as e:
        logger.exception("leave_room error: %s", e)
        await sio.emit('error', {'message': 'Internal server error during leave_room'}, to=sid)


@sio.event
async def player_action(sid, data: Dict):
    try:
        # Broadcast the player action to other room members
        await game_server.broadcast_to_room(sid, 'player_action', data)
    except Exception as e:
        logger.exception("player_action error: %s", e)


# REST endpoints on fastapi_app
@fastapi_app.get("/")
async def root():
    return {"message": "Fortnite-Style Battle Royale API", "status": "running", "version": "1.0.0"}


@fastapi_app.get("/api/health")
async def health():
    return {"status": "healthy", "rooms": len(game_server.rooms), "players": game_server.get_total_players()}


@fastapi_app.get("/api/rooms")
async def list_rooms():
    return {"rooms": [r.to_dict() for r in game_server.rooms.values()]}


@fastapi_app.on_event("startup")
async def on_startup():
    logger.info("Server starting: initializing database and services")
    try:
        await init_db()
        logger.info("Database initialized successfully")
    except Exception:
        logger.exception("Database initialization failed")
    # include auth router
    fastapi_app.include_router(auth_router)
    logger.info("Server started successfully")


@fastapi_app.on_event("shutdown")
async def on_shutdown():
    logger.info("Server shutting down")
    try:
        await game_server.cleanup()
    except Exception:
        logger.exception("Error during game_server.cleanup()")


# Wrap FastAPI app with Socket.IO ASGI app so both work together
socket_app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)

# Export the ASGI app as 'app' so uvicorn can find it
app = socket_app
