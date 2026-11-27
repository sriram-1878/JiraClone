import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, setApiToken, setApiWorkspaceId } from '../api/client';
import type { User, Workspace } from '../types';

interface AuthResponse {
  user: User;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  token?: string;
  storageMode?: 'mongodb' | 'local-store';
  connectionError?: string | null;
}

interface AuthContextValue {
  user: User | null;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  storageMode: 'mongodb' | 'local-store';
  connectionError: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    workspaceName?: string;
  }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string, description?: string) => Promise<Workspace>;
  refreshSession: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const STUDIO_AVATARS = [
  {
    label: 'Product Lead',
    url: '/src/assets/images/avatar_product_lead_1795773822603.jpg',
  },
  {
    label: 'Senior Engineer',
    url: '/src/assets/images/avatar_senior_engineer_1795773823861.jpg',
  },
  {
    label: 'Design Lead',
    url: '/src/assets/images/avatar_design_lead_1795773823741.jpg',
  },
  {
    label: 'QA Architect',
    url: '/src/assets/images/avatar_qa_architect_1795773824501.jpg',
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<'mongodb' | 'local-store'>('local-store');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((data: AuthResponse) => {
    if (data.token) setApiToken(data.token);
    setUser(data.user);
    setWorkspaces(data.workspaces || []);
    const wsId = data.activeWorkspaceId || data.workspaces?.[0]?._id || null;
    setActiveWorkspaceIdState(wsId);
    setApiWorkspaceId(wsId);
    if (data.storageMode) setStorageMode(data.storageMode);
    setConnectionError(data.connectionError ?? null);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest<AuthResponse>('/api/auth/me');
      applySession(data);
    } catch {
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspaceIdState(null);
      setApiToken(null);
      setApiWorkspaceId(null);
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    applySession(data);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    workspaceName?: string;
  }) => {
    const data = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    applySession(data);
  };

  const loginDemo = async () => {
    const data = await apiRequest<AuthResponse>('/api/auth/demo', {
      method: 'POST',
    });
    applySession(data);
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setApiToken(null);
      setApiWorkspaceId(null);
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspaceIdState(null);
    }
  };

  const switchWorkspace = (workspaceId: string) => {
    setActiveWorkspaceIdState(workspaceId);
    setApiWorkspaceId(workspaceId);
  };

  const createWorkspace = async (name: string, description = ''): Promise<Workspace> => {
    const res = await apiRequest<{ workspace: Workspace }>('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
    setWorkspaces((prev) => [...prev, res.workspace]);
    setActiveWorkspaceIdState(res.workspace._id);
    setApiWorkspaceId(res.workspace._id);
    return res.workspace;
  };

  const activeWorkspace = workspaces.find((w) => w._id === activeWorkspaceId) || workspaces[0] || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        activeWorkspace,
        storageMode,
        connectionError,
        loading,
        login,
        register,
        loginDemo,
        logout,
        switchWorkspace,
        createWorkspace,
        refreshSession,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
