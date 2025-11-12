"""
StormManager - Server-side storm system management
Handles safe zone shrinking, damage application, and state broadcasting
"""

import math
import time
import logging
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from enum import Enum

logger = logging.getLogger(__name__)


@dataclass
class Vector2:
    """2D vector for storm calculations"""
    x: float
    y: float

    def distance_to(self, other: 'Vector2') -> float:
        """Calculate distance between two vectors"""
        dx = self.x - other.x
        dy = self.y - other.y
        return math.sqrt(dx**2 + dy**2)


class StormManager:
    """
    Manages storm system: safe zone shrinking, damage application, broadcasting
    Server authority for all storm mechanics (anti-cheat)
    """

    def __init__(self, game_state_manager):
        """
        Initialize storm manager
        
        Args:
            game_state_manager: GameStateManager instance for player state access
        """
        self.game_state_manager = game_state_manager
        
        # Configuration from STORM_CONFIG
        self.shrink_intervals = [120, 180, 240, 300, 360]  # seconds between shrinks
        self.initial_radius = 500.0  # meters
        self.final_radius = 50.0  # meters
        self.damage_per_second = 5  # HP/sec
        
        # Shrinking parameters
        self.shrink_duration_base = 30  # seconds
        self.shrink_duration_increment = 10  # seconds per phase
        
        # State
        self.current_phase = 0
        self.is_shrinking = False
        self.shrink_start_time = 0.0
        self.shrink_duration = 0.0
        self.next_shrink_time = 0.0
        
        # Shrink data (for interpolation)
        self.old_radius = self.initial_radius
        self.new_radius = self.initial_radius
        self.old_center = Vector2(0.0, 0.0)
        self.new_center = Vector2(0.0, 0.0)
        
        logger.info("StormManager initialized")

    def initialize_storm(self, game_state) -> None:
        """
        Initialize storm for a new game
        
        Args:
            game_state: GameStateData instance
        """
        try:
            # Reset state
            self.current_phase = 0
            self.is_shrinking = False
            
            # Set initial values
            game_state.storm_radius = self.initial_radius
            game_state.storm_center = [0.0, 0.0]
            
            # Calculate first shrink time
            current_time = time.time()
            self.next_shrink_time = current_time + self.shrink_intervals[0]
            
            # Initialize shrink data
            self.old_radius = self.initial_radius
            self.new_radius = self.initial_radius
            self.old_center = Vector2(0.0, 0.0)
            self.new_center = Vector2(0.0, 0.0)
            
            logger.info(f"Storm initialized: radius={self.initial_radius}m, "
                       f"first shrink in {self.shrink_intervals[0]}s")
        
        except Exception as e:
            logger.error(f"Error initializing storm: {e}")

    def update(self, game_state, delta: float) -> None:
        """
        Update storm state each tick
        
        Args:
            game_state: GameStateData instance
            delta: Time delta since last frame (seconds)
        """
        try:
            # Only update during active gameplay
            if game_state.state != 'playing':
                return
            
            current_time = time.time()
            
            # Check for new shrink start
            if not self.is_shrinking and current_time >= self.next_shrink_time:
                self._start_shrink(game_state, current_time)
            
            # Update active shrink
            if self.is_shrinking:
                self._update_shrink(game_state, current_time)
            
            # Apply damage to players outside safe zone
            self._apply_storm_damage(game_state)
        
        except Exception as e:
            logger.error(f"Error updating storm: {e}")

    def _start_shrink(self, game_state, current_time: float) -> None:
        """
        Start a new shrink phase
        
        Args:
            game_state: GameStateData instance
            current_time: Current timestamp
        """
        try:
            self.is_shrinking = True
            self.shrink_start_time = current_time
            
            # Save old radius
            self.old_radius = game_state.storm_radius
            self.old_center.x = game_state.storm_center[0]
            self.old_center.y = game_state.storm_center[1]
            
            # Calculate new radius
            if self.current_phase < len(self.shrink_intervals) - 1:
                # Linear interpolation between initial and final radius
                progress = (self.current_phase + 1) / len(self.shrink_intervals)
                self.new_radius = self.initial_radius - (self.initial_radius - self.final_radius) * progress
                self.new_radius = max(self.new_radius, self.final_radius)
            else:
                self.new_radius = self.final_radius
            
            # Calculate shrink duration
            self.shrink_duration = self.shrink_duration_base + (self.current_phase * self.shrink_duration_increment)
            
            # Calculate new center (slight random offset)
            import random
            offset_x = random.uniform(-50, 50)
            offset_z = random.uniform(-50, 50)
            self.new_center.x = self.old_center.x + offset_x
            self.new_center.y = self.old_center.y + offset_z
            
            # Clamp to map bounds
            map_size = 1000.0
            self.new_center.x = max(-map_size/2, min(map_size/2, self.new_center.x))
            self.new_center.y = max(-map_size/2, min(map_size/2, self.new_center.y))
            
            logger.info(f"Storm phase {self.current_phase} started: "
                       f"{self.old_radius:.1f}m → {self.new_radius:.1f}m "
                       f"in {self.shrink_duration:.0f}s")
        
        except Exception as e:
            logger.error(f"Error starting shrink: {e}")

    def _update_shrink(self, game_state, current_time: float) -> None:
        """
        Update active shrink animation
        
        Args:
            game_state: GameStateData instance
            current_time: Current timestamp
        """
        try:
            elapsed = current_time - self.shrink_start_time
            progress = min(elapsed / self.shrink_duration, 1.0)
            
            # Easing function (ease-in-out-quad)
            if progress < 0.5:
                eased_progress = 2 * progress * progress
            else:
                eased_progress = 1 - 2 * (1 - progress) ** 2
            
            # Interpolate radius
            current_radius = self.old_radius + (self.new_radius - self.old_radius) * eased_progress
            game_state.storm_radius = current_radius
            
            # Check if shrink complete
            if progress >= 1.0:
                self._complete_shrink(game_state, current_time)
        
        except Exception as e:
            logger.error(f"Error updating shrink: {e}")

    def _complete_shrink(self, game_state, current_time: float) -> None:
        """
        Complete current shrink phase
        
        Args:
            game_state: GameStateData instance
            current_time: Current timestamp
        """
        try:
            self.is_shrinking = False
            game_state.storm_radius = self.new_radius
            game_state.storm_center = [self.new_center.x, self.new_center.y]
            
            self.current_phase += 1
            
            # Calculate next shrink time
            if self.current_phase < len(self.shrink_intervals):
                self.next_shrink_time = current_time + self.shrink_intervals[self.current_phase]
            else:
                self.next_shrink_time = None  # No more shrinks
            
            logger.info(f"Storm phase {self.current_phase - 1} completed: "
                       f"radius now {self.new_radius:.1f}m")
        
        except Exception as e:
            logger.error(f"Error completing shrink: {e}")

    def _apply_storm_damage(self, game_state) -> None:
        """
        Apply storm damage to players outside safe zone
        
        Args:
            game_state: GameStateData instance
        """
        try:
            storm_center = Vector2(game_state.storm_center[0], game_state.storm_center[1])
            
            for player_id, player in game_state.players.items():
                if not player.get('is_alive', False):
                    continue
                
                # Calculate distance from player to storm center
                player_pos = Vector2(player['position'].get('x', 0), player['position'].get('z', 0))
                distance = player_pos.distance_to(storm_center)
                
                # Apply damage if outside safe zone
                if distance > game_state.storm_radius:
                    current_health = player.get('health', 100)
                    
                    # Deduct storm damage
                    # Note: delta is roughly 0.05 (20 Hz tick)
                    # So damage per tick = 5 HP/sec * 0.05 = 0.25 HP
                    new_health = max(0, current_health - self.damage_per_second * 0.05)
                    
                    game_state.players[player_id]['health'] = new_health
                    
                    # Check for death
                    if new_health <= 0:
                        game_state.players[player_id]['is_alive'] = False
                        if game_state.players_alive > 0:
                            game_state.players_alive -= 1
                        logger.info(f"Player {player_id} died to storm")
        
        except Exception as e:
            logger.error(f"Error applying storm damage: {e}")

    def calculate_distance(self, position: List[float], center: List[float]) -> float:
        """
        Calculate 2D distance (horizontal plane)
        
        Args:
            position: Player position [x, y, z]
            center: Storm center [x, z]
            
        Returns:
            Distance in meters
        """
        dx = position[0] - center[0]
        dz = position[2] - center[1]
        return math.sqrt(dx**2 + dz**2)

    def get_time_until_next_shrink(self, current_time: float) -> float:
        """
        Get time remaining until next shrink
        
        Args:
            current_time: Current timestamp
            
        Returns:
            Seconds until next shrink (0 if none)
        """
        if self.next_shrink_time:
            return max(0, self.next_shrink_time - current_time)
        return 0

    def is_position_safe(self, position: List[float], game_state) -> bool:
        """
        Check if position is within safe zone
        
        Args:
            position: Position [x, y, z]
            game_state: GameStateData instance
            
        Returns:
            True if inside safe zone
        """
        storm_center = Vector2(game_state.storm_center[0], game_state.storm_center[1])
        player_pos = Vector2(position[0], position[2])
        distance = player_pos.distance_to(storm_center)
        return distance <= game_state.storm_radius

    def get_storm_info(self, game_state) -> dict:
        """
        Get complete storm information for clients
        
        Args:
            game_state: GameStateData instance
            
        Returns:
            Dictionary with storm state
        """
        current_time = time.time()
        return {
            'current_radius': game_state.storm_radius,
            'center': game_state.storm_center,
            'storm_radius': game_state.storm_radius,
            'is_shrinking': self.is_shrinking,
            'current_phase': self.current_phase,
            'next_shrink_time': self.next_shrink_time,
            'time_until_shrink': self.get_time_until_next_shrink(current_time),
            'damage_per_second': self.damage_per_second,
            'shrink_duration': self.shrink_duration if self.is_shrinking else 0,
            'old_radius': self.old_radius if self.is_shrinking else None,
            'new_radius': self.new_radius if self.is_shrinking else None,
            'new_center': [self.new_center.x, self.new_center.y] if self.is_shrinking else None,
        }
