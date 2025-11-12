import React, { useEffect, useRef, useState } from 'react';
import { MINIMAP_CONFIG, GAME_CONFIG } from '@/shared/constants';
import styles from '@/styles/Minimap.module.css';

interface MinimapProps {
  playerPosition: { x: number; z: number } | null;
  playerRotation: number;
  remotePlayers: Map<string, { x: number; z: number }>;
  safeZoneRadius: number;
  safeZoneCenter: [number, number];
  stormRadius: number;
  isInStorm: boolean;
}

/**
 * Minimap component - Canvas-based 2D map display
 * Shows storm, safe zone, and player positions
 */
export const Minimap: React.FC<MinimapProps> = ({
  playerPosition,
  playerRotation,
  remotePlayers,
  safeZoneRadius,
  safeZoneCenter,
  stormRadius,
  isInStorm,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  // Toggle minimap visibility on 'M' key
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'm') {
        setIsVisible((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  // Main render loop
  useEffect(() => {
    if (!canvasRef.current || !isVisible) {
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderMinimap = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      // Clear canvas
      ctx.fillStyle = '#2a2a2a';
      ctx.fillRect(0, 0, width, height);

      // Helper: world to minimap coordinates
      const worldToMinimap = (worldX: number, worldZ: number) => {
        const mapSize = GAME_CONFIG.MAP_SIZE;
        const scale = MINIMAP_CONFIG.SIZE / mapSize;
        const x = (worldX + mapSize / 2) * scale;
        const y = (worldZ + mapSize / 2) * scale;
        return { x, y };
      };

      // Draw storm (purple)
      const stormCenter = worldToMinimap(safeZoneCenter[0], safeZoneCenter[1]);
      const stormRadiusPixels = (stormRadius / GAME_CONFIG.MAP_SIZE) * MINIMAP_CONFIG.SIZE;

      ctx.fillStyle = 'rgba(136, 68, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(stormCenter.x, stormCenter.y, stormRadiusPixels, 0, Math.PI * 2);
      ctx.fill();

      // Draw safe zone (green)
      const safeZoneRadiusPixels = (safeZoneRadius / GAME_CONFIG.MAP_SIZE) * MINIMAP_CONFIG.SIZE;

      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(stormCenter.x, stormCenter.y, safeZoneRadiusPixels, 0, Math.PI * 2);
      ctx.stroke();

      // Draw remote players (white dots)
      ctx.fillStyle = '#ffffff';
      let playerCount = 0;

      remotePlayers.forEach((pos, playerId) => {
        if (playerCount >= MINIMAP_CONFIG.MAX_REMOTE_PLAYERS) return;

        const minimapPos = worldToMinimap(pos.x, pos.z);
        ctx.beginPath();
        ctx.arc(minimapPos.x, minimapPos.y, 3, 0, Math.PI * 2);
        ctx.fill();

        playerCount++;
      });

      // Draw local player (blue triangle)
      if (playerPosition) {
        const localPos = worldToMinimap(playerPosition.x, playerPosition.z);

        ctx.save();
        ctx.translate(localPos.x, localPos.y);
        ctx.rotate(playerRotation);

        ctx.fillStyle = '#4444ff';
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(-4, 4);
        ctx.lineTo(4, 4);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      // Draw compass
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('N', centerX, 15);
      ctx.fillText('S', centerX, height - 5);
      ctx.textAlign = 'left';
      ctx.fillText('W', 5, centerY + 4);
      ctx.textAlign = 'right';
      ctx.fillText('E', width - 15, centerY + 4);

      requestAnimationFrame(renderMinimap);
    };

    renderMinimap();
  }, [playerPosition, playerRotation, remotePlayers, safeZoneRadius, safeZoneCenter, stormRadius, isVisible]);

  if (!isVisible) {
    return null;
  }

  const distanceToEdge = Math.max(
    0,
    playerPosition
      ? Math.sqrt(
          (playerPosition.x - safeZoneCenter[0]) ** 2 + (playerPosition.z - safeZoneCenter[1]) ** 2
        ) - safeZoneRadius
      : 0
  );

  return (
    <div className={styles.minimapContainer}>
      <canvas
        ref={canvasRef}
        width={MINIMAP_CONFIG.SIZE}
        height={MINIMAP_CONFIG.SIZE}
        className={styles.minimapCanvas}
      />
      <div className={styles.minimapInfo}>
        {isInStorm ? (
          <span className={styles.inStorm}>IN STORM!</span>
        ) : (
          <span className={styles.distance}>{Math.round(distanceToEdge)}m</span>
        )}
      </div>
    </div>
  );
};
