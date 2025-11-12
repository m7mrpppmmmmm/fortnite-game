"""
game_state.py - Building System state tracking
Add these updates to existing PlayerStateData class
"""

from dataclasses import dataclass, field
from typing import Dict, Optional

# Add these fields to PlayerStateData class

@dataclass
class PlayerStateBuildingUpdates:
    """Building system additions to PlayerStateData"""
    
    # Add to PlayerStateData.__init__ or as class properties
    materials: int = 0  # Current wood/materials (0-999)
    max_materials: int = 999  # Material capacity
    building_pieces: list = field(default_factory=list)  # IDs of placed pieces
    
    # Add to PlayerStateData methods
    
    def add_materials(self, amount: int) -> int:
        """
        Add materials to player (e.g., from harvesting)
        
        Args:
            amount: Amount to add
            
        Returns:
            New material total
        """
        self.materials = min(self.materials + amount, self.max_materials)
        return self.materials
    
    def use_materials(self, amount: int) -> bool:
        """
        Use materials for building
        
        Args:
            amount: Amount to use
            
        Returns:
            True if successful, False if insufficient
        """
        if self.materials >= amount:
            self.materials -= amount
            return True
        return False
    
    def has_materials(self, amount: int) -> bool:
        """Check if player has enough materials"""
        return self.materials >= amount
    
    def set_materials(self, amount: int):
        """Set materials to exact amount"""
        self.materials = max(0, min(amount, self.max_materials))
    
    def reset_materials(self):
        """Reset to default"""
        self.materials = 0
    
    def add_building_piece(self, piece_id: str):
        """Track owned piece"""
        if piece_id not in self.building_pieces:
            self.building_pieces.append(piece_id)
    
    def remove_building_piece(self, piece_id: str):
        """Remove destroyed piece"""
        if piece_id in self.building_pieces:
            self.building_pieces.remove(piece_id)
    
    def to_dict(self) -> dict:
        """
        Convert to network data
        Include materials in player state updates
        """
        return {
            'id': self.id,
            'position': self.position,
            'materials': self.materials,
            'maxMaterials': self.max_materials,
            'buildingPieces': self.building_pieces,
            # ... other existing fields ...
        }


"""
Integration checklist for game_state.py:

1. Add to PlayerStateData class:
   - materials: int = 0
   - max_materials: int = 999
   - building_pieces: list = []

2. Add methods to PlayerStateData:
   - add_materials(amount: int) -> int
   - use_materials(amount: int) -> bool
   - has_materials(amount: int) -> bool
   - set_materials(amount: int)
   - reset_materials()
   - add_building_piece(piece_id: str)
   - remove_building_piece(piece_id: str)

3. Update to_dict() method:
   - Include 'materials' and 'maxMaterials' in response
   - Include 'buildingPieces' list

4. Update from_dict() or from_json():
   - Parse materials and maxMaterials from client data
   - Ignore player-supplied materials (server authority)

5. In game_state_update broadcast:
   - Include player materials in the state update payload
   - Example: {'playerId': str, 'materials': int, 'maxMaterials': int}

6. Anti-cheat:
   - Always validate material amounts server-side
   - Never trust client material values
   - Use BuildingManager for deduction on build events
   - Use BuildingManager for addition on harvest events

7. Persistence:
   - Save player materials to database on disconnect
   - Load materials on reconnect/join
"""
