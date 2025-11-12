import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface GameSettings {
  // Graphics
  graphicsQuality: 'low' | 'medium' | 'high';
  shadowQuality: 'low' | 'medium' | 'high';
  enableFog: boolean;
  enableShadows: boolean;

  // Audio
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;

  // Input
  mouseSensitivity: number;
  touchSensitivity: number;
  gamepadSensitivity: number;
  invertY: boolean;
  gamepadDeadzone: number;
  vibrationEnabled: boolean;
  buttonLayout: 'default' | 'custom';
  joystickSide: 'left' | 'right';

  // Gameplay
  autoPickupWeapons: boolean;
  showFPS: boolean;
  showMinimap: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  // Graphics
  graphicsQuality: 'medium',
  shadowQuality: 'medium',
  enableFog: true,
  enableShadows: true,

  // Audio
  masterVolume: 0.7,
  sfxVolume: 0.7,
  musicVolume: 0.5,

  // Input
  mouseSensitivity: 1.0,
  touchSensitivity: 1.0,
  gamepadSensitivity: 1.0,
  invertY: false,
  gamepadDeadzone: 0.15,
  vibrationEnabled: true,
  buttonLayout: 'default',
  joystickSide: 'left',

  // Gameplay
  autoPickupWeapons: false,
  showFPS: false,
  showMinimap: true,
};

export interface SettingsContextType {
  settings: GameSettings;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  resetSettings: () => void;
  saveSettings: () => void;
  loadSettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const useSettings = (): SettingsContextType => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
};

interface SettingsProviderProps {
  children: ReactNode;
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const updateSettings = (newSettings: Partial<GameSettings>): void => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      saveSettingsToStorage(updated);
      return updated;
    });
  };

  const resetSettings = (): void => {
    setSettings(DEFAULT_SETTINGS);
    saveSettingsToStorage(DEFAULT_SETTINGS);
  };

  const saveSettings = (): void => {
    saveSettingsToStorage(settings);
  };

  const loadSettings = (): void => {
    try {
      const saved = localStorage.getItem('game_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch (e) {
      console.warn('[SettingsContext] Failed to load settings:', e);
    }
  };

  const saveSettingsToStorage = (settingsToSave: GameSettings): void => {
    try {
      localStorage.setItem('game_settings', JSON.stringify(settingsToSave));
    } catch (e) {
      console.warn('[SettingsContext] Failed to save settings:', e);
    }
  };

  const value: SettingsContextType = {
    settings,
    updateSettings,
    resetSettings,
    saveSettings,
    loadSettings,
  };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};
