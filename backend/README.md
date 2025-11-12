# Backend Server - Fortnite-Style Battle Royale

FastAPI backend server with Socket.IO support to manage multiplayer game sessions.

## Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI application + WebSocket endpoints
│   ├── config.py            # Application settings
│   ├── database.py          # Database setup (SQLAlchemy async)
│   ├── models/              # DB models
│   ├── routes/              # REST API endpoints
│   ├── services/
│   │   └── game_server.py   # Room and player management
│   └── utils/
│       └── logger.py        # Logging setup
├── database/                # SQLite DB files
├── logs/                    # Log files
├── requirements.txt         # Python dependencies
├── .env.example             # Example env vars
└── Dockerfile               # Docker image
```

## Quick start

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1  # or .\venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# edit .env to set SECRET_KEY etc
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## WebSocket Events

Client → Server:
- `connect`, `create_room`, `join_room`, `leave_room`, `player_action`, `disconnect`

Server → Client:
- `connected`, `room_created`, `room_joined`, `player_joined`, `player_left`, `player_action`, `player_state_update`, `error`

## REST Endpoints
- `GET /` - basic info
- `GET /api/health` - health check
- `GET /api/rooms` - list active rooms

## Next steps
- Add authentication (JWT)
- Persist rooms / players to DB if needed
- Add game state manager, storm and combat systems
