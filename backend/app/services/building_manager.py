"""
BuildingManager - Server-side building system management
Handles all building operations with anti-cheat validation
"""

from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime
import logging
from enum import Enum

logger = logging.getLogger(__name__)


class BuildingType(str, Enum):
    """Building piece types"""
    WALL = 'wall'
    FLOOR = 'floor'
    RAMP = 'ramp'
    ROOF = 'roof'


class Surface(str, Enum):
    """Valid placement surfaces"""
    GROUND = 'ground'
    WALL = 'wall'
    FLOOR = 'floor'


@dataclass
class Vector3:
    """3D vector"""
    x: float
    y: float
    z: float

    def distance_to(self, other: 'Vector3') -> float:
        """Calculate distance between two vectors"""
        return ((self.x - other.x)**2 + (self.y - other.y)**2 + (self.z - other.z)**2)**0.5


@dataclass
class BuildingPiece:
    """Server-side building piece representation"""
    id: str
    type: BuildingType
    position: Vector3
    rotation: float
    owner_id: str
    health: int = 200
    created_at: datetime = None

    def __post_init__(self):
        if self.created_at is None:
            self.created_at = datetime.now()

    def to_dict(self) -> dict:
        """Convert to network data"""
        return {
            'id': self.id,
            'type': self.type.value,
            'position': {
                'x': self.position.x,
                'y': self.position.y,
                'z': self.position.z,
            },
            'rotation': self.rotation,
            'ownerId': self.owner_id,
            'health': self.health,
            'createdAt': self.created_at.timestamp(),
        }

    def take_damage(self, damage: int) -> bool:
        """
        Apply damage to piece
        Returns True if piece is destroyed
        """
        self.health -= damage
        return self.health <= 0


class BuildingManager:
    """
    Manages all building operations on server
    Validates all builds, maintains piece state, handles destruction
    """

    def __init__(self, sio, game_state_manager):
        """
        Initialize building manager
        
        Args:
            sio: python-socketio server instance
            game_state_manager: Game state manager for player data
        """
        self.sio = sio
        self.game_state_manager = game_state_manager
        self.pieces: Dict[str, BuildingPiece] = {}  # piece_id -> piece
        self.player_pieces: Dict[str, List[str]] = {}  # player_id -> [piece_ids]

        # Configuration
        self.MAX_MATERIALS = 999
        self.BUILD_DISTANCE = 5  # meters
        self.GRID_SIZE = 1.0
        self.MAX_BUILD_HEIGHT = 30
        self.MAX_PIECES_PER_PLAYER = 500
        self.PIECE_HEALTH = 200

        # Building costs
        self.BUILDING_COSTS = {
            BuildingType.WALL: 10,
            BuildingType.FLOOR: 10,
            BuildingType.RAMP: 10,
            BuildingType.ROOF: 10,
        }

        # Valid rotations (45-degree increments)
        self.VALID_ROTATIONS = [0, 90, 180, 270]

    async def handle_build_event(self, player_id: str, build_data: dict, room_id: str) -> Tuple[bool, str]:
        """
        Handle player build request with full validation
        
        Args:
            player_id: ID of building player
            build_data: Build event data {type, position, rotation, ownerId}
            room_id: Room/game ID for broadcasting
            
        Returns:
            (success: bool, message: str)
        """
        try:
            # Validate input
            if not self._validate_build_input(build_data):
                return False, "Invalid build data format"

            # Get player from game state
            player = self.game_state_manager.get_player(player_id)
            if not player:
                return False, "Player not found"

            # Parse build data
            piece_type = BuildingType(build_data['type'])
            position = Vector3(
                build_data['position']['x'],
                build_data['position']['y'],
                build_data['position']['z']
            )
            rotation = build_data['rotation']

            # Validation checks
            # 1. Material cost check
            cost = self.BUILDING_COSTS.get(piece_type, 10)
            if player.get('materials', 0) < cost:
                return False, f"Not enough materials. Need {cost}, have {player.get('materials', 0)}"

            # 2. Build distance check (from player position)
            player_pos = Vector3(
                player['position']['x'],
                player['position']['y'],
                player['position']['z']
            )
            distance = position.distance_to(player_pos)
            if distance > self.BUILD_DISTANCE:
                return False, f"Build too far. Distance: {distance:.1f}m, Max: {self.BUILD_DISTANCE}m"

            # 3. Height check
            if position.y > self.MAX_BUILD_HEIGHT or position.y < 0:
                return False, f"Invalid height: {position.y}. Max: {self.MAX_BUILD_HEIGHT}m"

            # 4. Rotation validation
            if rotation not in self.VALID_ROTATIONS:
                return False, f"Invalid rotation: {rotation}. Must be 0, 90, 180, or 270"

            # 5. Piece count limit
            player_pieces = self.player_pieces.get(player_id, [])
            if len(player_pieces) >= self.MAX_PIECES_PER_PLAYER:
                return False, f"Piece limit reached: {self.MAX_PIECES_PER_PLAYER}"

            # 6. Check grid collision (pieces can't overlap)
            if self._check_collision(position, piece_type):
                return False, "Collision detected - another piece exists here"

            # Create piece
            piece_id = f"piece_{player_id}_{len(player_pieces)}_{datetime.now().timestamp()}"
            piece = BuildingPiece(
                id=piece_id,
                type=piece_type,
                position=position,
                rotation=rotation,
                owner_id=player_id,
                health=self.PIECE_HEALTH
            )

            # Store piece
            self.pieces[piece_id] = piece
            if player_id not in self.player_pieces:
                self.player_pieces[player_id] = []
            self.player_pieces[player_id].append(piece_id)

            # Deduct materials from player
            self.game_state_manager.update_player(player_id, {
                'materials': player.get('materials', 0) - cost
            })

            # Broadcast piece_built to room
            await self.sio.emit(
                'piece_built',
                {
                    'piece': piece.to_dict(),
                    'playerId': player_id,
                },
                room=room_id
            )

            logger.info(f"Player {player_id} built {piece_type.value} at ({position.x}, {position.y}, {position.z})")
            return True, f"Built {piece_type.value}"

        except ValueError as e:
            return False, f"Invalid build type: {str(e)}"
        except Exception as e:
            logger.error(f"Build error: {str(e)}")
            return False, "Build failed - server error"

    async def handle_destroy_event(
        self,
        piece_id: str,
        damage: int,
        player_id: str,
        room_id: str
    ) -> Tuple[bool, str]:
        """
        Handle piece destruction (from shooting/combat)
        
        Args:
            piece_id: ID of piece to destroy
            damage: Damage amount
            player_id: ID of attacking player
            room_id: Room ID for broadcasting
            
        Returns:
            (success: bool, message: str)
        """
        try:
            piece = self.pieces.get(piece_id)
            if not piece:
                return False, "Piece not found"

            # Apply damage
            destroyed = piece.take_damage(damage)

            # Broadcast piece_damaged
            await self.sio.emit(
                'piece_damaged',
                {
                    'pieceId': piece_id,
                    'damage': damage,
                    'health': piece.health,
                    'destroyedBy': player_id,
                },
                room=room_id
            )

            if destroyed:
                # Remove piece
                del self.pieces[piece_id]
                if piece.owner_id in self.player_pieces:
                    self.player_pieces[piece.owner_id].remove(piece_id)

                # Broadcast destruction
                await self.sio.emit(
                    'piece_destroyed',
                    {
                        'pieceId': piece_id,
                        'destroyedBy': player_id,
                    },
                    room=room_id
                )

                logger.info(f"Piece {piece_id} destroyed by {player_id}")

            return True, "Damage applied"

        except Exception as e:
            logger.error(f"Destroy error: {str(e)}")
            return False, "Destroy failed"

    async def handle_harvest_event(
        self,
        object_id: str,
        object_type: str,
        player_id: str,
        amount: int,
        room_id: str
    ) -> Tuple[bool, str]:
        """
        Handle resource harvesting
        
        Args:
            object_id: ID of harvestable object
            object_type: Type of object (tree/crate)
            player_id: ID of harvesting player
            amount: Resources harvested
            room_id: Room ID for broadcasting
            
        Returns:
            (success: bool, message: str)
        """
        try:
            # Validate amount
            if amount <= 0 or amount > 100:
                return False, "Invalid harvest amount"

            # Get player
            player = self.game_state_manager.get_player(player_id)
            if not player:
                return False, "Player not found"

            # Check material capacity
            current = player.get('materials', 0)
            if current + amount > self.MAX_MATERIALS:
                amount = self.MAX_MATERIALS - current

            # Update player materials
            self.game_state_manager.update_player(player_id, {
                'materials': current + amount
            })

            # Broadcast harvest event
            await self.sio.emit(
                'object_harvested',
                {
                    'objectId': object_id,
                    'objectType': object_type,
                    'playerId': player_id,
                    'amount': amount,
                },
                room=room_id
            )

            logger.info(f"Player {player_id} harvested {amount} from {object_type}")
            return True, f"Harvested {amount} wood"

        except Exception as e:
            logger.error(f"Harvest error: {str(e)}")
            return False, "Harvest failed"

    def _validate_build_input(self, build_data: dict) -> bool:
        """Validate build event structure"""
        required_fields = ['type', 'position', 'rotation', 'ownerId']
        if not all(field in build_data for field in required_fields):
            return False

        pos = build_data.get('position', {})
        if not all(k in pos for k in ['x', 'y', 'z']):
            return False

        try:
            BuildingType(build_data['type'])
            return True
        except ValueError:
            return False

    def _check_collision(self, position: Vector3, piece_type: BuildingType) -> bool:
        """Check if position collides with existing pieces (simple grid check)"""
        grid_size = self.GRID_SIZE
        for piece in self.pieces.values():
            dist = position.distance_to(piece.position)
            if dist < grid_size:
                return True
        return False

    def get_player_pieces(self, player_id: str) -> List[dict]:
        """Get all pieces owned by player"""
        piece_ids = self.player_pieces.get(player_id, [])
        return [
            self.pieces[pid].to_dict()
            for pid in piece_ids
            if pid in self.pieces
        ]

    def get_all_pieces(self) -> List[dict]:
        """Get all pieces in world"""
        return [piece.to_dict() for piece in self.pieces.values()]

    def get_piece_count(self, player_id: str) -> int:
        """Get piece count for player"""
        return len(self.player_pieces.get(player_id, []))

    async def cleanup_player_pieces(self, player_id: str, room_id: str):
        """Remove all pieces when player disconnects"""
        piece_ids = self.player_pieces.get(player_id, [])[:]
        for piece_id in piece_ids:
            if piece_id in self.pieces:
                del self.pieces[piece_id]

        if player_id in self.player_pieces:
            del self.player_pieces[player_id]

        logger.info(f"Cleaned up {len(piece_ids)} pieces for disconnected player {player_id}")
