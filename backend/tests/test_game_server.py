import pytest
import asyncio
from unittest.mock import AsyncMock

from app.services.game_server import GameServer


@pytest.fixture
def mock_sio():
    m = AsyncMock()
    # Ensure enter_room/leave_room/emit are coroutine mocks
    m.enter_room = AsyncMock()
    m.leave_room = AsyncMock()
    m.emit = AsyncMock()
    return m


@pytest.fixture
def game_server(mock_sio):
    return GameServer(mock_sio)


@pytest.mark.asyncio
async def test_create_room(game_server):
    sid = 'sid1'
    player = {'player_id': 'p1', 'username': 'Alice'}
    res = await game_server.create_room(sid, player, max_players=4)
    assert res['success'] is True
    code = res['room_code']
    assert code in game_server.rooms
    assert sid in game_server.rooms[code].players


@pytest.mark.asyncio
async def test_join_room(game_server):
    sid1 = 'sid1'
    player1 = {'player_id': 'p1', 'username': 'Alice'}
    res1 = await game_server.create_room(sid1, player1, max_players=4)
    code = res1['room_code']

    sid2 = 'sid2'
    player2 = {'player_id': 'p2', 'username': 'Bob'}
    res2 = await game_server.join_room(sid2, code, player2)
    assert res2['success'] is True
    assert game_server.rooms[code].get_player_count() == 2


@pytest.mark.asyncio
async def test_leave_room(game_server):
    sid = 'sid1'
    player = {'player_id': 'p1', 'username': 'Alice'}
    res = await game_server.create_room(sid, player, max_players=4)
    code = res['room_code']
    await game_server.leave_room(sid, code)
    assert code not in game_server.rooms


@pytest.mark.asyncio
async def test_room_full(game_server):
    sid1 = 's1'
    sid2 = 's2'
    sid3 = 's3'
    p1 = {'player_id': 'p1', 'username': 'A'}
    p2 = {'player_id': 'p2', 'username': 'B'}
    p3 = {'player_id': 'p3', 'username': 'C'}
    res = await game_server.create_room(sid1, p1, max_players=2)
    code = res['room_code']
    await game_server.join_room(sid2, code, p2)
    res3 = await game_server.join_room(sid3, code, p3)
    assert res3['success'] is False


@pytest.mark.asyncio
async def test_handle_disconnect(game_server):
    sid = 'sid1'
    player = {'player_id': 'p1', 'username': 'Alice'}
    res = await game_server.create_room(sid, player, max_players=4)
    code = res['room_code']
    await game_server.handle_disconnect(sid)
    assert code not in game_server.rooms
