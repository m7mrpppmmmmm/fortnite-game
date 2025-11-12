"""
main.py - Building System WebSocket handlers
Add these handlers to existing main.py file
"""

from app.services.building_manager import BuildingManager

# Add these imports to main.py
import logging
logger = logging.getLogger(__name__)

# Create global building manager (initialize after sio and game_state_manager)
building_manager: BuildingManager = None


def initialize_building_manager(sio, game_state_manager):
    """
    Call this in main.py startup after GameStateManager is initialized
    
    Example in app startup:
        from app.services.building_manager import BuildingManager
        building_manager = BuildingManager(sio, game_state_manager)
    """
    global building_manager
    building_manager = BuildingManager(sio, game_state_manager)
    logger.info("BuildingManager initialized")


# Add these WebSocket event handlers to main.py

@sio.event
async def build_piece(sid, data, room_id=None):
    """
    Handle player building request
    
    Expected data:
    {
        'type': 'wall'|'floor'|'ramp'|'roof',
        'position': {'x': float, 'y': float, 'z': float},
        'rotation': float (0|90|180|270),
        'ownerId': string
    }
    """
    try:
        # Get player ID from session
        player_id = sid  # Or from stored session data
        
        # Get room ID (game session)
        room_id = player_id  # Or from session
        
        # Call building manager
        success, message = await building_manager.handle_build_event(
            player_id=player_id,
            build_data=data,
            room_id=room_id
        )
        
        # Send response to client
        await sio.emit('build_response', {
            'success': success,
            'message': message,
        }, to=sid)
        
        # If successful, piece_built will be broadcast by building_manager
        
    except Exception as e:
        logger.error(f"build_piece error: {str(e)}")
        await sio.emit('build_response', {
            'success': False,
            'message': 'Server error',
        }, to=sid)


@sio.event
async def destroy_piece(sid, data, room_id=None):
    """
    Handle piece destruction (from shooting/combat)
    
    Expected data:
    {
        'pieceId': string,
        'damage': int,
        'destroyedBy': string (optional)
    }
    """
    try:
        player_id = sid
        room_id = player_id
        
        piece_id = data.get('pieceId')
        damage = data.get('damage', 50)
        destroyed_by = data.get('destroyedBy', player_id)
        
        success, message = await building_manager.handle_destroy_event(
            piece_id=piece_id,
            damage=damage,
            player_id=destroyed_by,
            room_id=room_id
        )
        
        # piece_damaged and piece_destroyed events broadcasted by building_manager
        
    except Exception as e:
        logger.error(f"destroy_piece error: {str(e)}")


@sio.event
async def harvest_object(sid, data, room_id=None):
    """
    Handle resource harvesting
    
    Expected data:
    {
        'objectId': string,
        'objectType': 'tree'|'crate',
        'amount': int
    }
    """
    try:
        player_id = sid
        room_id = player_id
        
        object_id = data.get('objectId')
        object_type = data.get('objectType')
        amount = data.get('amount', 30)
        
        success, message = await building_manager.handle_harvest_event(
            object_id=object_id,
            object_type=object_type,
            player_id=player_id,
            amount=amount,
            room_id=room_id
        )
        
        # object_harvested event broadcasted by building_manager
        
    except Exception as e:
        logger.error(f"harvest_object error: {str(e)}")


@sio.event
async def get_building_pieces(sid, data=None):
    """
    Request all building pieces in world (for level initialization)
    
    Response: {'pieces': [BuildingPieceData, ...]}
    """
    try:
        pieces = building_manager.get_all_pieces()
        await sio.emit('building_pieces', {
            'pieces': pieces,
        }, to=sid)
        
    except Exception as e:
        logger.error(f"get_building_pieces error: {str(e)}")
        await sio.emit('building_pieces', {
            'pieces': [],
        }, to=sid)


@sio.event
async def get_player_pieces(sid, data=None):
    """
    Request player's building pieces
    
    Response: {'pieces': [BuildingPieceData, ...], 'playerId': string}
    """
    try:
        player_id = data.get('playerId') if data else sid
        pieces = building_manager.get_player_pieces(player_id)
        
        await sio.emit('player_pieces', {
            'pieces': pieces,
            'playerId': player_id,
        }, to=sid)
        
    except Exception as e:
        logger.error(f"get_player_pieces error: {str(e)}")


@sio.event
async def disconnect(sid):
    """
    Clean up pieces when player disconnects
    """
    try:
        room_id = sid  # Or from session
        await building_manager.cleanup_player_pieces(sid, room_id)
        logger.info(f"Cleaned up building pieces for player {sid}")
    except Exception as e:
        logger.error(f"Disconnect cleanup error: {str(e)}")


"""
Integration checklist for main.py:

1. Add imports:
   - from app.services.building_manager import BuildingManager
   - import logging

2. In app startup/initialization (where game_state_manager is created):
   - Call: initialize_building_manager(sio, game_state_manager)

3. Add these @sio.event handlers:
   - build_piece(sid, data)
   - destroy_piece(sid, data)
   - harvest_object(sid, data)
   - get_building_pieces(sid, data)
   - get_player_pieces(sid, data)

4. Update disconnect handler:
   - Add cleanup for building pieces
   - Call: await building_manager.cleanup_player_pieces(player_id, room_id)

5. For game_state updates:
   - When materials are updated, broadcast to clients:
     await sio.emit('materials_update', {...}, room=room_id)

6. Error handling:
   - All handlers should have try/except
   - Log errors appropriately
   - Send error responses to clients
"""
