import React, { useState, useEffect } from 'react';
import styles from '@/styles/SettingsModal.module.css';
import { useSettings } from '@/contexts/SettingsContext';
import { GameSettings } from '@/contexts/SettingsContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { settings, updateSettings, resetSettings } = useSettings();
  const [currentTab, setCurrentTab] = useState<'graphics' | 'audio' | 'controls' | 'gameplay'>(
    'graphics',
  );
  const [localSettings, setLocalSettings] = useState<GameSettings>(settings);

  // Update local settings when global settings change
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  if (!isOpen) return null;

  const handleSettingChange = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const updated = { ...localSettings, [key]: value };
    setLocalSettings(updated);
    updateSettings(updated);
  };

  const handleResetToDefaults = () => {
    resetSettings();
  };

  const handleClose = () => {
    onClose();
  };

  const renderGraphicsTab = () => (
    <div className={styles.tabContent}>
      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Rendering</h3>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Graphics Quality</label>
          <div className={styles.settingControl}>
            <select
              className={styles.select}
              value={localSettings.graphicsQuality}
              onChange={(e) => handleSettingChange('graphicsQuality', e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="ultra">Ultra</option>
            </select>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Shadow Quality</label>
          <div className={styles.settingControl}>
            <select
              className={styles.select}
              value={localSettings.shadowQuality}
              onChange={(e) => handleSettingChange('shadowQuality', e.target.value)}
            >
              <option value="off">Off</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.enableFog}
              onChange={(e) => handleSettingChange('enableFog', e.target.checked)}
            />
            <span>Enable Fog</span>
          </label>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.enableShadows}
              onChange={(e) => handleSettingChange('enableShadows', e.target.checked)}
            />
            <span>Enable Shadows</span>
          </label>
        </div>
      </div>

      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Display</h3>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>FOV</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="60"
              max="120"
              value={localSettings.fieldOfView}
              onChange={(e) => handleSettingChange('fieldOfView', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.fieldOfView}°</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.showFPS}
              onChange={(e) => handleSettingChange('showFPS', e.target.checked)}
            />
            <span>Show FPS Counter</span>
          </label>
        </div>
      </div>
    </div>
  );

  const renderAudioTab = () => (
    <div className={styles.tabContent}>
      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Volume</h3>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Master Volume</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="0"
              max="100"
              value={localSettings.masterVolume}
              onChange={(e) => handleSettingChange('masterVolume', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.masterVolume}%</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>SFX Volume</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="0"
              max="100"
              value={localSettings.sfxVolume}
              onChange={(e) => handleSettingChange('sfxVolume', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.sfxVolume}%</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Music Volume</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="0"
              max="100"
              value={localSettings.musicVolume}
              onChange={(e) => handleSettingChange('musicVolume', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.musicVolume}%</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderControlsTab = () => (
    <div className={styles.tabContent}>
      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Mouse</h3>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Mouse Sensitivity</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="10"
              max="200"
              value={localSettings.mouseSensitivity}
              onChange={(e) => handleSettingChange('mouseSensitivity', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.mouseSensitivity}%</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.invertY}
              onChange={(e) => handleSettingChange('invertY', e.target.checked)}
            />
            <span>Invert Y Axis</span>
          </label>
        </div>
      </div>

      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Touch</h3>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Touch Sensitivity</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="10"
              max="200"
              value={localSettings.touchSensitivity}
              onChange={(e) => handleSettingChange('touchSensitivity', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.touchSensitivity}%</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Joystick Side</label>
          <div className={styles.settingControl}>
            <select
              className={styles.select}
              value={localSettings.joystickSide}
              onChange={(e) => handleSettingChange('joystickSide', e.target.value)}
            >
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      </div>

      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Gamepad</h3>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Gamepad Sensitivity</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="10"
              max="200"
              value={localSettings.gamepadSensitivity}
              onChange={(e) => handleSettingChange('gamepadSensitivity', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.gamepadSensitivity}%</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Deadzone</label>
          <div className={styles.settingControl}>
            <input
              type="range"
              min="0"
              max="50"
              value={localSettings.gamepadDeadzone}
              onChange={(e) => handleSettingChange('gamepadDeadzone', parseInt(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.sliderValue}>{localSettings.gamepadDeadzone}%</span>
          </div>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.enableVibration}
              onChange={(e) => handleSettingChange('enableVibration', e.target.checked)}
            />
            <span>Vibration Feedback</span>
          </label>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.settingLabel}>Button Layout</label>
          <div className={styles.settingControl}>
            <select
              className={styles.select}
              value={localSettings.buttonLayout}
              onChange={(e) => handleSettingChange('buttonLayout', e.target.value)}
            >
              <option value="xbox">Xbox</option>
              <option value="playstation">PlayStation</option>
              <option value="custom">Custom</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );

  const renderGameplayTab = () => (
    <div className={styles.tabContent}>
      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Gameplay</h3>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.autoPickup}
              onChange={(e) => handleSettingChange('autoPickup', e.target.checked)}
            />
            <span>Auto Pickup Items</span>
          </label>
        </div>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.showMinimap}
              onChange={(e) => handleSettingChange('showMinimap', e.target.checked)}
            />
            <span>Show Minimap</span>
          </label>
        </div>
      </div>

      <div className={styles.settingGroup}>
        <h3 className={styles.settingGroupTitle}>Debug</h3>

        <div className={styles.settingItem}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={localSettings.showFPS}
              onChange={(e) => handleSettingChange('showFPS', e.target.checked)}
            />
            <span>Show Debug Info</span>
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className={styles.modalOverlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Settings</h2>
          <button className={styles.closeButton} onClick={handleClose}>
            ✕
          </button>
        </div>

        <div className={styles.content}>
          <ul className={styles.tabList}>
            {['graphics', 'audio', 'controls', 'gameplay'].map((tab) => (
              <li key={tab}>
                <button
                  className={`${styles.tabButton} ${currentTab === tab ? styles.active : ''}`}
                  onClick={() => setCurrentTab(tab as typeof currentTab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              </li>
            ))}
          </ul>

          <div className={styles.tabContent}>
            {currentTab === 'graphics' && renderGraphicsTab()}
            {currentTab === 'audio' && renderAudioTab()}
            {currentTab === 'controls' && renderControlsTab()}
            {currentTab === 'gameplay' && renderGameplayTab()}
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.buttonGroup}>
            <button className={styles.btnDanger} onClick={handleResetToDefaults}>
              Reset to Defaults
            </button>
            <button className={styles.btnSecondary} onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
