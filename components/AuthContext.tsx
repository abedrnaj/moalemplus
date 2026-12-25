import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  TeacherProfile,
  getTeacherId,
  fetchProfile,
  upsertProfile,
  fetchLessonPlans,
  createLessonPlan
} from '../services/cloudflareDb';

interface AuthContextType {
  isLoggedIn: boolean;
  login: () => Promise<boolean>;
  logout: () => Promise<void>;
  user: TeacherProfile | null;
  savedPlans: any[];
  savePlan: (plan: any) => Promise<boolean>;
  refreshPlans: () => Promise<void>;
  updateProfile: (updates: Partial<TeacherProfile>) => Promise<void>;
  isAuthReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  isLoggingIn: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function buildDefaultProfile(uid: string): TeacherProfile {
  return {
    uid,
    displayName: 'معلم مبدع',
    specialization: 'تكنولوجيا المعلومات والذكاء الاصطناعي',
    photoURL: '',
    role: 'teacher',
    createdAt: new Date().toISOString()
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<TeacherProfile | null>(null);
  const [savedPlans, setSavedPlans] = useState<any[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn] = useState(false);

  const clearAuthError = () => setAuthError(null);

  const refreshPlans = useCallback(async () => {
    const plans = await fetchLessonPlans();
    setSavedPlans(plans);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const uid = getTeacherId();
      const defaultProfile = buildDefaultProfile(uid);
      if (active) setUser(defaultProfile);

      try {
        const [remoteProfile, plans] = await Promise.all([
          fetchProfile(),
          fetchLessonPlans()
        ]);
        if (!active) return;
        if (remoteProfile) {
          setUser(remoteProfile);
        }
        setSavedPlans(plans);
      } finally {
        if (active) setIsAuthReady(true);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const login = async (): Promise<boolean> => {
    setAuthError(null);
    return true;
  };

  const logout = async () => {
    setAuthError(null);
  };

  const updateProfile = async (updates: Partial<TeacherProfile>) => {
    const current = user || buildDefaultProfile(getTeacherId());
    const merged = { ...current, ...updates };
    setUser(merged);
    try {
      const saved = await upsertProfile(merged);
      if (saved) setUser(saved);
    } catch (error) {
      console.error('Error updating profile:', error);
      setAuthError('تعذّر حفظ الملف الشخصي على قاعدة البيانات.');
    }
  };

  const savePlan = async (plan: any): Promise<boolean> => {
    setAuthError(null);
    const activeUser = user || buildDefaultProfile(getTeacherId());
    try {
      const saved = await createLessonPlan({
        ...plan,
        authorId: activeUser.uid
      });
      setSavedPlans(prev => [saved, ...prev]);
      return true;
    } catch (error) {
      console.error('Error saving lesson plan:', error);
      setAuthError('تعذّر حفظ خطة الدرس في قاعدة بيانات Cloudflare D1.');
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{
      isLoggedIn: true,
      login,
      logout,
      user,
      savedPlans,
      savePlan,
      refreshPlans,
      updateProfile,
      isAuthReady,
      authError,
      clearAuthError,
      isLoggingIn
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
