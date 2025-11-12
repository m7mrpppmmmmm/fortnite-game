import React, { useEffect, useRef, useState } from 'react';
import GameEngine from '@/game/GameEngine';
import AssetLoader from '@/game/AssetLoader';
import { useAuth } from '@/contexts/AuthContext';
import styles from '@/styles/GameScene.module.css';

const GameScene: React.FC = () => {
  const { user } = useAuth();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        if (!canvasRef.current) return;
        const canvasEl = document.createElement('canvas');
        canvasEl.className = styles.gameCanvas;
        canvasRef.current.appendChild(canvasEl);

        const engine = GameEngine.getInstance();
        engineRef.current = engine;
        const loader = engine.assetLoader;
        loader.setProgressCallback((p) => { if (mounted) setLoadingProgress(Math.round(p)); });
        const manifest = loader.getDefaultManifest();
        await loader.preloadAssets(manifest);
        await engine.initialize(canvasEl);
        engine.start();
        if (mounted) setIsLoading(false);
      } catch (e: any) {
        console.error('Game init error', e);
        setError(e?.message || String(e));
        setIsLoading(false);
      }
    };
    init();

    const handleResize = () => { engineRef.current?.resize(); };
    window.addEventListener('resize', handleResize);

    return () => {
      mounted = false;
      window.removeEventListener('resize', handleResize);
      try { engineRef.current?.stop(); engineRef.current?.dispose(); } catch (e) { /* ignore */ }
      if (canvasRef.current) canvasRef.current.innerHTML = '';
    };
  }, [user]);

  if (error) {
    return (
      <div className={styles.errorScreen}>
        <h2>Failed to Load Game</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className={styles.gameContainer} ref={canvasRef}>
      {isLoading && (
        <div className={styles.loadingScreen}>
          <div className={styles.loadingContent}>
            <h2>Loading Game...</h2>
            <div className={styles.progressBar}>
              <div className={styles.progressFill} style={{ width: `${loadingProgress}%` }} />
            </div>
            <p>{loadingProgress}%</p>
            <p className={styles.loadingTip}>Tip: Use WASD to move, Space to jump!</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameScene;
