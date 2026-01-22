import React, { createContext, useContext, useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_REACT_APP_API_URL || "http://localhost:3000";

interface AuthContextType {
  user: any | null;
  isAuthenticated: boolean;
  loading: boolean; // ✅ ADD THIS
  login: (credentials: any) => Promise<{ success: boolean; user?: any; error?: string }>;
  loginWithData: (userObj: any, token?: string) => void;
  logout: () => void;
  updateUser: (userObj: any) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  loading: true, // ✅ DEFAULT TO TRUE
  login: async () => ({ success: false }),
  loginWithData: () => {},
  logout: () => {},
  updateUser: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true); // ✅ ADD LOADING STATE

  // Load user from localStorage on mount
  useEffect(() => {
    const initializeAuth = () => {
      try {
        setLoading(true); // ✅ START LOADING
        const storedUser = localStorage.getItem('user');
        const storedToken = localStorage.getItem('user_token') || localStorage.getItem('token');
        const adminUser = localStorage.getItem('admin_user');
        const adminToken = localStorage.getItem('admin_token');
        
        let userData = null;
        let userToken = null;
        
        if (storedUser) {
          userData = JSON.parse(storedUser);
          userToken = storedToken;
        } else if (adminUser) {
          userData = JSON.parse(adminUser);
          userToken = adminToken || storedToken;
        }
        
        if (userData) {
          if (userToken && !userData.token) {
            userData.token = userToken;
          }
          setUser(userData);
        }
      } catch (error) {
        console.error('❌ Error initializing auth:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('user_token');
        localStorage.removeItem('token');
        localStorage.removeItem('admin_user');
        localStorage.removeItem('admin_token');
        setUser(null);
      } finally {
        setLoading(false); // ✅ STOP LOADING
      }
    };

    initializeAuth();

    const onStorage = (e: StorageEvent) => {
      if (['user', 'admin_user', 'user_token', 'admin_token', 'token'].includes(e.key)) {
        const stored = localStorage.getItem("user") || localStorage.getItem("admin_user");
        
        if (stored) {
          try {
            const userData = JSON.parse(stored);
            const token = localStorage.getItem('admin_token') || 
                         localStorage.getItem('user_token') || 
                         localStorage.getItem('token');
            
            if (token && !userData.token) {
              userData.token = token;
            }
            setUser(userData);
          } catch (error) {
            console.error('Error parsing stored user data:', error);
            setUser(null);
          }
        } else {
          setUser(null);
        }
      }
    };
    
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = async (credentials: any) => {
    try {
      setLoading(true); // ✅ START LOADING
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Login failed: ${response.status}`);
      }

      const data = await response.json();
      const userWithToken = {
        ...data.reply,
        token: data.accessToken
      };

      setUser(userWithToken);
      
      if (userWithToken.role === 'admin') {
        localStorage.setItem('admin_user', JSON.stringify(userWithToken));
        localStorage.setItem('admin_token', data.accessToken);
      } else {
        localStorage.setItem('user', JSON.stringify(userWithToken));
        localStorage.setItem('user_token', data.accessToken);
      }
      
      return { success: true, user: userWithToken };
    } catch (error) {
      console.error('❌ Login error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false); // ✅ STOP LOADING
    }
  };

  const loginWithData = (userObj: any, token?: string) => {
    setLoading(true); // ✅ START LOADING
    const userWithToken = {
      ...userObj,
      token: token || userObj.token
    };

    setUser(userWithToken);
    
    if (userWithToken.role === 'admin') {
      localStorage.setItem('admin_user', JSON.stringify(userWithToken));
      if (token) {
        localStorage.setItem('admin_token', token);
      }
    } else {
      localStorage.setItem('user', JSON.stringify(userWithToken));
      if (token) {
        localStorage.setItem('user_token', token);
      }
    }
    setLoading(false); // ✅ STOP LOADING
  };

  const updateUser = (userObj: any) => {
    const updatedUser = {
      ...userObj,
      token: userObj.token || user?.token
    };
    
    setUser(updatedUser);
    
    if (updatedUser.role === 'admin') {
      localStorage.setItem('admin_user', JSON.stringify(updatedUser));
    } else {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const logout = async () => {
    setLoading(true); // ✅ START LOADING
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok && response.status !== 401) {
        console.error('Logout API returned error:', response.status);
      }
    } catch (error) {
      console.error('Logout API error:', error);
    }

    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("user_token");
    localStorage.removeItem("token");
    localStorage.removeItem("admin_user");
    localStorage.removeItem("admin_token");
    setLoading(false); // ✅ STOP LOADING
  };

  const isAuthenticated = Boolean(user && user.token);

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      loading, // ✅ EXPORT LOADING STATE
      login, 
      loginWithData, 
      logout, 
      updateUser 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}