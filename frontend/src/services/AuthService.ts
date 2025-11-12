import axios, { AxiosInstance } from 'axios';
import {
  UserRegistration,
  UserCredentials,
  AuthResponse,
  UserData,
} from '@/shared/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

class AuthService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({ baseURL: API_BASE_URL, timeout: 10000 });
    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.api.interceptors.request.use((config) => {
      const token = this.getStoredToken();
      config.headers = config.headers ?? {};
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      config.headers['Content-Type'] = 'application/json';
      return config;
    });

    this.api.interceptors.response.use(
      (res) => res.data,
      (err) => {
        const status = err?.response?.status;
        if (status === 401) {
          // Token expired or invalid - clear storage
          this.clearAuthData();
          // Note: navigation to login should be handled by AuthContext
        }
        const message = err?.response?.data?.detail || err.message || 'Request failed';
        return Promise.reject(new Error(message));
      }
    );
  }

  private saveAuthData(auth: AuthResponse) {
    try {
      if (auth.access_token) {
        localStorage.setItem(TOKEN_KEY, auth.access_token);
      }
      if (auth.user) {
        localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
      }
    } catch (e) {
      console.error('Failed to save auth data', e);
    }
  }

  clearAuthData() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (e) {
      console.error('Failed to clear auth data', e);
    }
  }

  getStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch (e) {
      console.error('Failed to read token', e);
      return null;
    }
  }

  getStoredUser(): UserData | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as UserData) : null;
    } catch (e) {
      console.error('Failed to read user data', e);
      return null;
    }
  }

  async register(userData: UserRegistration): Promise<AuthResponse> {
    try {
      const data = await this.api.post('/api/auth/register', userData);
      const resp = data as AuthResponse;
      this.saveAuthData(resp);
      return resp;
    } catch (err: any) {
      throw err;
    }
  }

  async login(credentials: UserCredentials): Promise<AuthResponse> {
    try {
      const data = await this.api.post('/api/auth/login', credentials);
      const resp = data as AuthResponse;
      this.saveAuthData(resp);
      return resp;
    } catch (err: any) {
      throw err;
    }
  }

  async guestLogin(): Promise<AuthResponse> {
    try {
      const data = await this.api.post('/api/auth/guest-login', {});
      const resp = data as AuthResponse;
      this.saveAuthData(resp);
      return resp;
    } catch (err: any) {
      throw err;
    }
  }

  async getCurrentUser(): Promise<UserData> {
    try {
      const data = await this.api.get('/api/auth/me');
      return data as UserData;
    } catch (err: any) {
      // If token invalid, interceptors already cleared token
      throw err;
    }
  }

  async logout(): Promise<void> {
    try {
      // optional server-side logout
      try {
        await this.api.post('/api/auth/logout');
      } catch (_) {
        // ignore server errors, JWT is stateless
      }
      this.clearAuthData();
    } catch (err) {
      console.error('Logout failed', err);
    }
  }

  // Placeholder for refresh token flow
  async refreshToken(): Promise<AuthResponse> {
    try {
      const data = await this.api.post('/api/auth/refresh', {});
      const resp = data as AuthResponse;
      this.saveAuthData(resp);
      return resp;
    } catch (err: any) {
      throw err;
    }
  }

  isAuthenticated(): boolean {
    const t = this.getStoredToken();
    return !!t;
  }
}

export const authService = new AuthService();

export default authService;
