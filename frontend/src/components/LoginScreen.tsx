import React, { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import styles from '@/styles/LoginScreen.module.css';
import {
  validateUsername,
  validateEmail,
  validatePassword,
  validatePasswordMatch,
} from '@/utils/validation';

const LoginScreen: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const { login, register, guestLogin, isLoading, error, clearError } = useAuth();
  const navigate = useNavigate();

  const resetForm = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setValidationErrors({});
    clearError();
  };

  const handleModeSwitch = (m: 'login' | 'register') => {
    setMode(m);
    resetForm();
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const u = validateUsername(username.trim());
    if (!u.valid) errors.username = u.error || 'Invalid username';
    if (mode === 'register') {
      const e = validateEmail(email.trim());
      if (!e.valid) errors.email = e.error || 'Invalid email';
      const p = validatePassword(password);
      if (!p.valid) errors.password = p.error || 'Invalid password';
      const pm = validatePasswordMatch(password, confirmPassword);
      if (!pm.valid) errors.confirmPassword = pm.error || 'Passwords do not match';
    } else {
      const p = validatePassword(password);
      if (!p.valid) errors.password = p.error || 'Invalid password';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    if (!validateForm()) return;
    try {
      if (mode === 'login') {
        await login(username.trim(), password);
        navigate('/menu');
      } else {
        await register(username.trim(), email.trim(), password, confirmPassword);
        navigate('/menu');
      }
    } catch (err) {
      // errors are surfaced via context.error
      console.error(err);
    }
  };

  const handleGuest = async () => {
    clearError();
    try {
      await guestLogin();
      navigate('/menu');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className={styles.loginScreen}>
      <div className={styles.loginCard}>
        <div className={styles.loginHeader}>
          <h1>Fortnite-Style Battle Royale</h1>
          <p>Welcome back, soldier!</p>
        </div>

        <div className={styles.modeTabs}>
          <button className={`${styles.modeTab} ${mode === 'login' ? styles.active : ''}`} onClick={() => handleModeSwitch('login')}>Login</button>
          <button className={`${styles.modeTab} ${mode === 'register' ? styles.active : ''}`} onClick={() => handleModeSwitch('register')}>Register</button>
        </div>

        {error && (
          <div className={styles.errorBanner} role="alert">
            <span>{error}</span>
            <button onClick={clearError}>×</button>
          </div>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="username">Username</label>
            <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your username" required />
            {validationErrors.username && <span className={styles.error}>{validationErrors.username}</span>}
          </div>

          {mode === 'register' && (
            <div className={styles.formGroup}>
              <label htmlFor="email">Email (optional)</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
              {validationErrors.email && <span className={styles.error}>{validationErrors.email}</span>}
            </div>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <div className={styles.passwordInput}>
              <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
              <button type="button" className={styles.togglePassword} aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)}>{showPassword ? '🙈' : '👁️'}</button>
            </div>
            {validationErrors.password && <span className={styles.error}>{validationErrors.password}</span>}
          </div>

          {mode === 'register' && (
            <div className={styles.formGroup}>
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm your password" required />
              {validationErrors.confirmPassword && <span className={styles.error}>{validationErrors.confirmPassword}</span>}
            </div>
          )}

          <button type="submit" className={styles.submitBtn} disabled={isLoading}>{isLoading ? <span className={styles.loading} /> : mode === 'login' ? 'Login' : 'Create Account'}</button>

          <button type="button" className={styles.guestBtn} onClick={handleGuest} disabled={isLoading}>Play as Guest</button>
        </form>

        <div className={styles.loginFooter}>
          {mode === 'login' ? (
            <span>Don't have an account? <button onClick={() => handleModeSwitch('register')}>Sign up</button></span>
          ) : (
            <span>Already have an account? <button onClick={() => handleModeSwitch('login')}>Login</button></span>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
