
import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db, googleProvider, OperationType, handleFirestoreError } from '../firebase';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where, limit, addDoc } from 'firebase/firestore';

interface AuthContextType {
  isLoggedIn: boolean;
  login: () => Promise<boolean>;
  logout: () => Promise<void>;
  user: any | null;
  savedPlans: any[];
  savePlan: (plan: any) => Promise<boolean>;
  isAuthReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  isLoggingIn: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapAuthErrorToArabic(error: any): string {
  const code = error?.code || '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'المتصفح حظر نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة (Popups) والمحاولة مجدداً.';
    case 'auth/popup-closed-by-user':
      return 'تم إغلاق نافذة تسجيل الدخول قبل إكمال العملية.';
    case 'auth/cancelled-popup-request':
      return 'تم إلغاء طلب تسجيل الدخول السابق.';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق (Domain) غير مضاف إلى النطاقات المصرح بها في إعدادات Firebase Authentication.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول عبر Google غير مفعّل في مشروع Firebase. يرجى تفعيله من لوحة تحكم Firebase.';
    case 'auth/network-request-failed':
      return 'تعذّر الاتصال بالشبكة. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.';
    default:
      return error?.message
        ? `تعذّر تسجيل الدخول: ${error.message}`
        : 'حدث خطأ غير متوقع أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [savedPlans, setSavedPlans] = useState<any[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const clearAuthError = () => setAuthError(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setIsLoggedIn(true);
          const fallbackProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'معلم مبدع',
            photoURL: firebaseUser.photoURL || `https://i.pravatar.cc/150?u=${firebaseUser.uid}`,
            role: 'teacher',
            createdAt: new Date().toISOString()
          };
          setUser(fallbackProfile);

          // Get or create user profile in Firestore
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          let userDoc = null;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (error) {
            try {
              handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
            } catch {
              // Error already logged with structured context; keep user signed in with fallback profile
            }
          }

          if (userDoc && !userDoc.exists()) {
            try {
              if (firebaseUser.email) {
                await setDoc(userDocRef, fallbackProfile);
              }
            } catch (error) {
              try {
                handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
              } catch {
                // Error already logged; keep session usable
              }
            }
          } else if (userDoc && userDoc.exists()) {
            setUser(userDoc.data());
          }
        } else {
          setIsLoggedIn(false);
          setUser(null);
          setSavedPlans([]);
        }
      } finally {
        setIsAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen for saved plans (client-side sort avoids requiring a composite Firestore index)
  useEffect(() => {
    if (!isAuthReady || !isLoggedIn || !user?.uid) return;
    const q = query(
      collection(db, 'lessonPlans'),
      where('authorId', '==', user.uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const plans: any[] = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setSavedPlans(plans);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'lessonPlans');
      } catch {
        // Logged with full context
      }
    });

    return () => unsubscribe();
  }, [isAuthReady, isLoggedIn, user?.uid]);

  const login = async (): Promise<boolean> => {
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (error) {
      console.error("Login Error:", error);
      setAuthError(mapAuthErrorToArabic(error));
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setAuthError(null);
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  const savePlan = async (plan: any): Promise<boolean> => {
    if (!isLoggedIn || !user?.uid) {
      setAuthError('يرجى تسجيل الدخول لحفظ خطط الدروس في أرشيفك.');
      return false;
    }
    try {
      await addDoc(collection(db, 'lessonPlans'), {
        ...plan,
        authorId: user.uid,
        createdAt: new Date().toISOString()
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'lessonPlans');
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{
      isLoggedIn,
      login,
      logout,
      user,
      savedPlans,
      savePlan,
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
