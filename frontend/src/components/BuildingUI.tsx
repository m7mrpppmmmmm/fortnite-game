import React, { useState, useEffect, useCallback } from 'react';
import styles from './BuildingUI.module.css';

interface BuildingUIProps {
  buildingSystem: any;
  materialSystem: any;
  player: any;
}

/**
 * BuildingUI - React component for building mode UI overlay
 * Displays piece selector, materials, placement indicator, harvest bar
 */
export const BuildingUI: React.FC<BuildingUIProps> = ({
  buildingSystem,
  materialSystem,
  player,
}) => {
  // Building state
  const [isBuildMode, setIsBuildMode] = useState(false);
  const [selectedType, setSelectedType] = useState<string>('wall');
  const [materials, setMaterials] = useState(player?.materials || 0);
  const [canPlace, setCanPlace] = useState(true);

  // Harvest state
  const [isHarvesting, setIsHarvesting] = useState(false);
  const [harvestProgress, setHarvestProgress] = useState(0);
  const [harvestTarget, setHarvestTarget] = useState<string | null>(null);

  // Error message
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorTimer, setErrorTimer] = useState<NodeJS.Timeout | null>(null);

  // Building event listeners
  useEffect(() => {
    const handleBuildModeEnabled = (enabled: boolean) => {
      setIsBuildMode(enabled);
    };

    const handleTypeSelected = (type: string) => {
      setSelectedType(type);
    };

    const handlePiecePlaced = () => {
      setCanPlace(true);
    };

    const handleBuildingError = (message: string) => {
      setErrorMessage(message);
      if (errorTimer) clearTimeout(errorTimer);
      const timer = setTimeout(() => {
        setErrorMessage(null);
      }, 3000);
      setErrorTimer(timer);
    };

    // Material event listeners
    const handleMaterialCollected = (data: { amount: number; total: number }) => {
      setMaterials(data.total);
    };

    const handleHarvestStarted = (data: { targetId: string; targetType: string }) => {
      setIsHarvesting(true);
      setHarvestTarget(data.targetId);
      setHarvestProgress(0);
    };

    const handleHarvestProgress = (data: { progress: number; targetId: string }) => {
      if (data.targetId === harvestTarget) {
        setHarvestProgress(data.progress);
      }
    };

    const handleHarvestStopped = () => {
      setIsHarvesting(false);
      setHarvestProgress(0);
      setHarvestTarget(null);
    };

    // Register listeners
    buildingSystem?.on('building:mode-enabled', handleBuildModeEnabled);
    buildingSystem?.on('building:type-selected', handleTypeSelected);
    buildingSystem?.on('building:piece-placed', handlePiecePlaced);
    buildingSystem?.on('building:error', handleBuildingError);

    materialSystem?.on('material:collected', handleMaterialCollected);
    materialSystem?.on('material:harvest-started', handleHarvestStarted);
    materialSystem?.on('material:harvest-progress', handleHarvestProgress);
    materialSystem?.on('material:harvest-stopped', handleHarvestStopped);

    // Cleanup
    return () => {
      buildingSystem?.off('building:mode-enabled', handleBuildModeEnabled);
      buildingSystem?.off('building:type-selected', handleTypeSelected);
      buildingSystem?.off('building:piece-placed', handlePiecePlaced);
      buildingSystem?.off('building:error', handleBuildingError);

      materialSystem?.off('material:collected', handleMaterialCollected);
      materialSystem?.off('material:harvest-started', handleHarvestStarted);
      materialSystem?.off('material:harvest-progress', handleHarvestProgress);
      materialSystem?.off('material:harvest-stopped', handleHarvestStopped);

      if (errorTimer) clearTimeout(errorTimer);
    };
  }, [buildingSystem, materialSystem, harvestTarget, errorTimer]);

  return (
    <div className={styles.buildingUI}>
      {/* Materials display - Top Left */}
      <div className={styles.materialsPanel}>
        <div className={styles.materialIcon}>🪵</div>
        <div className={styles.materialAmount}>{materials}</div>
        <div className={styles.materialMax}>/ 999</div>
      </div>

      {/* Build mode indicator - Top Center */}
      {isBuildMode && (
        <div className={styles.buildModeIndicator}>
          <div className={styles.buildModeLabel}>BUILD MODE</div>
          <div className={styles.controlsHint}>
            Q: Toggle | F1-F4: Pieces | G: Rotate | Click: Place | RClick: Cancel
          </div>
        </div>
      )}

      {/* Error message */}
      {errorMessage && (
        <div className={styles.errorMessage}>{errorMessage}</div>
      )}

      {/* Piece selector - Bottom Center (F1-F4) */}
      {isBuildMode && (
        <div className={styles.pieceSelector}>
          <div className={styles.pieceSelectorLabel}>Select Piece Type:</div>
          <div className={styles.pieceButtons}>
            <button
              className={`${styles.pieceButton} ${
                selectedType === 'wall' ? styles.active : ''
              }`}
              title="F1: Wall"
            >
              <div className={styles.pieceButtonLabel}>Wall</div>
              <div className={styles.pieceButtonKey}>F1</div>
            </button>

            <button
              className={`${styles.pieceButton} ${
                selectedType === 'floor' ? styles.active : ''
              }`}
              title="F2: Floor"
            >
              <div className={styles.pieceButtonLabel}>Floor</div>
              <div className={styles.pieceButtonKey}>F2</div>
            </button>

            <button
              className={`${styles.pieceButton} ${
                selectedType === 'ramp' ? styles.active : ''
              }`}
              title="F3: Ramp"
            >
              <div className={styles.pieceButtonLabel}>Ramp</div>
              <div className={styles.pieceButtonKey}>F3</div>
            </button>

            <button
              className={`${styles.pieceButton} ${
                selectedType === 'roof' ? styles.active : ''
              }`}
              title="F4: Roof"
            >
              <div className={styles.pieceButtonLabel}>Roof</div>
              <div className={styles.pieceButtonKey}>F4</div>
            </button>
          </div>
        </div>
      )}

      {/* Placement indicator - Center */}
      {isBuildMode && (
        <div className={styles.placementIndicator}>
          <div className={`${styles.indicator} ${canPlace ? styles.valid : styles.invalid}`}>
            {canPlace ? '✓ Can Place' : '✗ Cannot Place'}
          </div>
        </div>
      )}

      {/* Harvest bar - Bottom Right */}
      {isHarvesting && (
        <div className={styles.harvestBar}>
          <div className={styles.harvestLabel}>Harvesting...</div>
          <div className={styles.harvestProgressContainer}>
            <div
              className={styles.harvestProgressFill}
              style={{ width: `${harvestProgress * 100}%` }}
            />
          </div>
          <div className={styles.harvestPercentage}>{Math.round(harvestProgress * 100)}%</div>
        </div>
      )}
    </div>
  );
};

export default BuildingUI;
