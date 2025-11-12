import React, { useEffect, useRef, useState } from 'react';
import GameEngine from '@/game/GameEngine';
import { useAuth } from '@/contexts/AuthContext';
import styles from '@/styles/GameScreen.module.css';

const GameScreen: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        if (!canvasRef.current) return;
        const engine = new GameEngine(canvasRef.current);
        engineRef.current = engine;
        engine.assetLoader.onProgressCallback((p) => {
          if (!mounted) return;
          setLoadingProgress(Math.round(p.percentage));
        });
        await engine.assetLoader.preloadEssentialAssets();
        engine.start();
        if (mounted) setIsLoading(false);
      } catch (err: any) {
        console.error('Failed to initialize game engine:', err);
        setError('Failed to load game. Please refresh.');
      }
    };
    init();
    return () => {
      mounted = false;
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, [user]);

  if (error) {
    return (
      <div className={styles.errorScreen}>
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <>
      {isLoading && (
        <div className={styles.loadingScreen}>
          <div className={styles.loadingContent}>
            <h2>Loading Game...</h2>
            <div className={styles.progressBar}>
              <div className={styles.progressFill} style={{ width: `${loadingProgress}%` }} />
            </div>
            <p>{loadingProgress}%</p>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className={styles.gameCanvas} style={{ display: isLoading ? 'none' : 'block' }} />

      {!isLoading && <div className={styles.gameUi}>{/* overlay UI */}</div>}
    </>
  );
};

export default GameScreen;
