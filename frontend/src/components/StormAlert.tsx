import React, { useEffect, useState } from 'react';
import styles from '@/styles/StormAlert.module.css';

interface StormAlertProps {
  timeUntilShrink: number;
  currentPhase: number;
  isShrinking: boolean;
  isInStorm: boolean;
  distanceToSafeZone: number;
}

/**
 * StormAlert component - Displays storm warnings and countdown timer
 * Shows alerts when storm is shrinking or player is in danger
 */
export const StormAlert: React.FC<StormAlertProps> = ({
  timeUntilShrink,
  currentPhase,
  isShrinking,
  isInStorm,
  distanceToSafeZone,
}) => {
  const [showShrinkingAlert, setShowShrinkingAlert] = useState(false);
  const [directionToSafeZone, setDirectionToSafeZone] = useState(0);

  // Show shrinking alert for 3 seconds when shrink starts
  useEffect(() => {
    if (isShrinking) {
      setShowShrinkingAlert(true);
      const timeout = setTimeout(() => setShowShrinkingAlert(false), 3000);
      return () => clearTimeout(timeout);
    }
  }, [isShrinking]);

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  // Determine timer color based on remaining time
  const getTimerClass = (): string => {
    if (timeUntilShrink <= 30) return styles.timerValueCritical;
    if (timeUntilShrink <= 60) return styles.timerValueWarning;
    return '';
  };

  // Determine warning text
  const getWarningText = (): string => {
    if (timeUntilShrink <= 10) return 'MOVING NOW!';
    if (timeUntilShrink <= 30) return 'GET TO SAFE ZONE!';
    return '';
  };

  return (
    <>
      {/* Storm Timer - Top Center */}
      {timeUntilShrink > 0 && !isShrinking && (
        <div className={styles.stormTimer}>
          <div className={styles.timerLabel}>Storm Closing In</div>
          <div className={`${styles.timerValue} ${getTimerClass()}`}>
            {formatTime(timeUntilShrink)}
          </div>
          {timeUntilShrink <= 30 && getWarningText() && (
            <div className={styles.timerWarning}>{getWarningText()}</div>
          )}
        </div>
      )}

      {/* Shrinking Alert - Center Screen */}
      {showShrinkingAlert && (
        <div className={styles.shrinkingAlert}>
          <div className={styles.alertIcon}>⚠️</div>
          <div className={styles.alertText}>STORM IS CLOSING!</div>
          <div className={styles.alertSubtext}>Move to the safe zone</div>
        </div>
      )}

      {/* In Storm Warning */}
      {isInStorm && (
        <div className={styles.inStormWarning}>
          <div className={styles.stormVignette} />

          <div className={styles.stormDamageIndicator}>
            <div className={styles.damageIcon}>💀</div>
            <div className={styles.damageText}>TAKING DAMAGE</div>
            <div className={styles.damageAmount}>-5 HP/sec</div>
          </div>

          <div
            className={styles.directionArrow}
            style={{
              transform: `translateX(-50%) rotate(${directionToSafeZone}deg)`,
            }}
          >
            ➜
          </div>

          <div className={styles.distanceText}>
            {Math.round(distanceToSafeZone)}m to safe zone
          </div>
        </div>
      )}

      {/* Phase Indicator - Bottom Left */}
      <div className={styles.phaseIndicator}>
        <span className={styles.phaseLabel}>Phase</span>
        <span className={styles.phaseNumber}>
          {currentPhase + 1}/6
        </span>
      </div>
    </>
  );
};
