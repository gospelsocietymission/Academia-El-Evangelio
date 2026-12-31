import React, { useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  Lock,
  Loader2,
  LogOut,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';
import {
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';

interface AdminAuthGateProps {
  onBack: () => void;
  children: (ctx: { user: User; onSignOut: () => Promise<void> }) => React.ReactNode;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  onBack,
  children,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError(null);

      if (!currentUser) {
        setIsAuthorized(false);
        setCheckingRole(false);
        setAuthReady(true);
        return;
      }

      if (!currentUser.emailVerified || !currentUser.email) {
        setIsAuthorized(false);
        setCheckingRole(false);
        setAuthReady(true);
        return;
      }

      // Primary owner email (verified via Google Auth)
      if (
        currentUser.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
      ) {
        setIsAuthorized(true);
        setCheckingRole(false);
        setAuthReady(true);
        return;
      }

      // Otherwise verify membership in Firestore /admins/{uid}
      setCheckingRole(true);
      const adminPath = `admins/${currentUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAuthorized(snap.exists());
      } catch (err) {
        // Record structured context without leaking unauthorized access
        try {
          handleFirestoreError(err, OperationType.GET, adminPath);
        } catch {
          // Denied or unavailable -> keep strictly unauthorized
        }
        setIsAuthorized(false);
      } finally {
        setCheckingRole(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Se cerró la ventana de inicio de sesión antes de completar el acceso.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('El navegador bloqueó la ventana emergente. Permite ventanas emergentes e intenta nuevamente.');
      } else {
        setAuthError('No se pudo iniciar sesión con Google. Intenta de nuevo.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setIsAuthorized(false);
    } catch {
      setAuthError('No se pudo cerrar sesión correctamente. Recarga la página.');
    }
  };

  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center justify-center p-6 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm font-medium text-slate-300">
          Verificando acceso privado...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-7 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
              <Lock className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-white">
                Administración · Acceso Privado
              </h1>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Esta área es de uso exclusivo para la administración y generación de reportes a patrocinadores. Inicia sesión con tu cuenta de Google autorizada para continuar.
              </p>
            </div>
          </div>

          {authError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-950/60 border border-red-800/70 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-semibold text-sm flex items-center justify-center gap-2.5 shadow transition-colors cursor-pointer"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  <span>Conectando...</span>
                </>
              ) : (
                <span>Iniciar sesión con Google</span>
              )}
            </button>

            <button
              type="button"
              onClick={onBack}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al sitio principal</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-red-900/60 shadow-2xl p-7 sm:p-8 space-y-6 text-center">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-400/30 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-white">
                Acceso denegado
              </h1>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                La cuenta <strong className="text-slate-200">{user.email || 'seleccionada'}</strong> no tiene permiso para ingresar al panel privado de Administración.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar sesión e intentar con otra cuenta</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al sitio principal</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ user, onSignOut: handleSignOut })}</>;
};
