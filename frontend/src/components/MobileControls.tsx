import React, { useEffect, useRef, useState } from 'react';
import styles from '@/styles/MobileControls.module.css';
import { InputManager } from '@/game/input';

interface MobileControlsProps {
  inputManager: InputManager;
}

export const MobileControls: React.FC<MobileControlsProps> = ({ inputManager }) => {
  const joystickRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const [buildModeActive, setBuildModeActive] = useState(false);
  const [activePiece, setActivePiece] = useState(0);
  const [activeWeapon, setActiveWeapon] = useState(1);
  const joystickCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joystickRadiusRef = useRef(50);

  // Initialize joystick position
  useEffect(() => {
    if (joystickRef.current) {
      const rect = joystickRef.current.getBoundingClientRect();
      joystickCenterRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
      joystickRadiusRef.current = rect.width / 2 - 10;
    }
  }, []);

  // Handle joystick touch start
  const handleJoystickStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    updateJoystickPosition(touch.clientX, touch.clientY, true);
  };

  // Handle joystick touch move
  const handleJoystickMove = (e: React.TouchEvent) => {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    updateJoystickPosition(touch.clientX, touch.clientY);
  };

  // Handle joystick touch end
  const handleJoystickEnd = () => {
    if (stickRef.current) {
      stickRef.current.style.transform = 'translate(0, 0)';
    }
    inputManager.setInputState({
      forward: false,
      backward: false,
      left: false,
      right: false,
    });
  };

  const updateJoystickPosition = (touchX: number, touchY: number, isStart = false) => {
    const deltaX = touchX - joystickCenterRef.current.x;
    const deltaY = touchY - joystickCenterRef.current.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    let limitedDeltaX = deltaX;
    let limitedDeltaY = deltaY;

    if (distance > joystickRadiusRef.current) {
      const angle = Math.atan2(deltaY, deltaX);
      limitedDeltaX = Math.cos(angle) * joystickRadiusRef.current;
      limitedDeltaY = Math.sin(angle) * joystickRadiusRef.current;
    }

    if (stickRef.current) {
      stickRef.current.style.transform = `translate(${limitedDeltaX}px, ${limitedDeltaY}px)`;
    }

    // Calculate normalized values
    const normalizedX = limitedDeltaX / joystickRadiusRef.current;
    const normalizedY = limitedDeltaY / joystickRadiusRef.current;

    // Deadzone
    const deadzone = 0.2;
    const absX = Math.abs(normalizedX);
    const absY = Math.abs(normalizedY);

    const movement = {
      forward: absY > deadzone && normalizedY < -0.3,
      backward: absY > deadzone && normalizedY > 0.3,
      left: absX > deadzone && normalizedX < -0.3,
      right: absX > deadzone && normalizedX > 0.3,
    };

    inputManager.setInputState(movement);
  };

  // Shoot button handler
  const handleShoot = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    e.currentTarget.addEventListener('touchend', () => {
      inputManager.setInputState({ shoot: false });
    });
    inputManager.setInputState({ shoot: true });
  };

  // Jump button handler
  const handleJump = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    inputManager.setInputState({ jump: true });
    setTimeout(() => {
      inputManager.setInputState({ jump: false });
    }, 100);
  };

  // Reload button handler
  const handleReload = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    inputManager.setInputState({ reload: true });
    setTimeout(() => {
      inputManager.setInputState({ reload: false });
    }, 100);
  };

  // Build mode toggle
  const handleBuildMode = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    const newBuildMode = !buildModeActive;
    setBuildModeActive(newBuildMode);
    inputManager.setInputState({ buildMode: newBuildMode });
  };

  // Piece type handlers
  const handlePieceType = (pieceType: number) => {
    setActivePiece(pieceType);
    inputManager.setInputState({
      currentPiece: pieceType,
    });
  };

  // Rotate piece handler
  const handleRotate = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    inputManager.setInputState({ rotatePiece: true });
    setTimeout(() => {
      inputManager.setInputState({ rotatePiece: false });
    }, 100);
  };

  // Weapon switch handler
  const handleWeaponSwitch = (weapon: number) => {
    setActiveWeapon(weapon);
    inputManager.setInputState({ currentWeapon: weapon });
  };

  const pieces = ['⬜', '🟥', '🟨', '🟦'];
  const pieceNames = ['Wall', 'Ramp', 'Floor', 'Pyramid'];

  return (
    <div className={styles.mobileControls}>
      {/* Joystick */}
      <div
        className={styles.joystickContainer}
        ref={joystickRef}
        onTouchStart={handleJoystickStart}
        onTouchMove={handleJoystickMove}
        onTouchEnd={handleJoystickEnd}
      >
        <div className={styles.joystickBase}>
          <div className={styles.joystickStick} ref={stickRef} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className={styles.actionButtons}>
        <button
          className={styles.btnShoot}
          onTouchStart={handleShoot}
          onMouseDown={handleShoot}
          title="Shoot"
        >
          🔫
        </button>
        <button
          className={styles.btnJump}
          onTouchStart={handleJump}
          onMouseDown={handleJump}
          title="Jump"
        >
          ⬆️
        </button>
        <button
          className={styles.btnReload}
          onTouchStart={handleReload}
          onMouseDown={handleReload}
          title="Reload"
        >
          🔄
        </button>
      </div>

      {/* Build Mode Button */}
      <button
        className={`${styles.btnBuildMode} ${buildModeActive ? styles.active : ''}`}
        onTouchStart={handleBuildMode}
        onMouseDown={handleBuildMode}
        title="Build Mode"
      >
        🏗️
      </button>

      {/* Weapon Switch (right side) */}
      <div className={styles.weaponSwitch}>
        {[1, 2, 3, 4].map((weapon) => (
          <button
            key={weapon}
            className={`${activeWeapon === weapon ? styles.active : ''}`}
            onTouchStart={() => handleWeaponSwitch(weapon)}
            onMouseDown={() => handleWeaponSwitch(weapon)}
            title={`Weapon ${weapon}`}
          >
            {weapon}
          </button>
        ))}
      </div>

      {/* Build Controls (visible when build mode active) */}
      {buildModeActive && (
        <div className={styles.buildControls}>
          <div className={styles.pieceButtons}>
            {pieces.map((piece, idx) => (
              <button
                key={idx}
                className={activePiece === idx ? styles.active : ''}
                onTouchStart={() => handlePieceType(idx)}
                onMouseDown={() => handlePieceType(idx)}
                title={pieceNames[idx]}
              >
                {piece}
              </button>
            ))}
          </div>
          <button className={styles.btnRotate} onTouchStart={handleRotate} onMouseDown={handleRotate}>
            Rotate
          </button>
        </div>
      )}
    </div>
  );
};
