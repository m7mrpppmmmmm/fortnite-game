import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import styles from '@/styles/MainMenu.module.css';

const MainMenu: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [roomCode, setRoomCode] = useState('');

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  const handlePlayNow = () => {
    // TODO: wire up to network manager in later phase
    navigate('/game');
  };

  const handleJoinRoom = () => setShowJoinRoom(true);

  const handleJoinRoomSubmit = () => {
    if (roomCode.length !== 6) return;
    // TODO: implement join via socket in Phase 6
    navigate('/game');
  };

  const handleSettings = () => setShowSettings(true);

  const handleLogout = async () => {
    if (!confirm('Are you sure you want to logout?')) return;
    await logout();
    navigate('/login');
  };

  return (
    <div className={styles.mainMenu}>
      <header className={styles.menuHeader}>
        <h1>Fortnite-Style Battle Royale</h1>
        <div className={styles.userInfo}>
          <div className={styles.username}>{user?.username}</div>
          {user?.is_guest && <div className={styles.guestBadge}>Guest</div>}
          <button className={styles.logoutBtn} onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className={styles.menuContent}>
        <div className={styles.menuButtons}>
          <button className={`${styles.menuBtn} ${styles.primary}`} onClick={handlePlayNow}>
            <span>Play Now</span>
            <small>Create a new game</small>
          </button>

          <button className={`${styles.menuBtn} ${styles.secondary}`} onClick={handleJoinRoom}>
            <span>Join Game</span>
            <small>Enter room code</small>
          </button>

          <button className={`${styles.menuBtn} ${styles.secondary}`} onClick={handleSettings}>
            <span>Settings</span>
            <small>Customize your experience</small>
          </button>
        </div>

        {!user?.is_guest && (
          <section className={styles.statsSection}>
            <h2>Your Stats</h2>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statValue}>{user?.stats?.total_games ?? 0}</div>
                <div className={styles.statLabel}>Games Played</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statValue}>{user?.stats?.wins ?? 0}</div>
                <div className={styles.statLabel}>Wins</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statValue}>{user?.stats?.kills ?? 0}</div>
                <div className={styles.statLabel}>Total Kills</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statValue}>{Math.floor(((user?.stats?.wins ?? 0) / Math.max(1, (user?.stats?.total_games ?? 1))) * 100) || 0}%</div>
                <div className={styles.statLabel}>Win Rate</div>
              </div>
            </div>
          </section>
        )}

        {user?.is_guest && (
          <div className={styles.guestPrompt}>
            <h3>Playing as Guest</h3>
            <p>Create an account to save your progress and stats!</p>
            <button className={styles.upgradeBtn} onClick={() => navigate('/login')}>Create Account</button>
          </div>
        )}
      </main>

      {showJoinRoom && (
        <div className={styles.modalOverlay} onClick={() => setShowJoinRoom(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Join Game</h2>
            <p>Enter the 6-character room code:</p>
            <input className={styles.roomCodeInput} value={roomCode} onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} />
            <div className={styles.modalButtons}>
              <button className={styles.btnPrimary} onClick={handleJoinRoomSubmit} disabled={roomCode.length !== 6}>Join</button>
              <button className={styles.btnSecondary} onClick={() => setShowJoinRoom(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className={styles.modalOverlay} onClick={() => setShowSettings(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Settings</h2>
            <p>Audio, Graphics and Controls will be available in a future update.</p>
            <div className={styles.modalButtons}>
              <button className={styles.btnPrimary} onClick={() => setShowSettings(false)}>Save</button>
              <button className={styles.btnSecondary} onClick={() => setShowSettings(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MainMenu;
