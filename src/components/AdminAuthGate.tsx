import React, { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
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
  CheckCircle2,
  Mail,
  Eye,
  EyeOff,
  RefreshCw,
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
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSigningInEmail, setIsSigningInEmail] = useState(false);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [isReloadingVerify, setIsReloadingVerify] = useState(false);

  const evaluateAuthorization = useCallback(async (currentUser: User | null) => {
    setUser(currentUser);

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

    // Primary owner email (verified)
    if (currentUser.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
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
  }, []);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      void evaluateAuthorization(currentUser);
    });
    return unsubscribe;
  }, [evaluateAuthorization]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setIsSigningInEmail(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      setPassword('');
      await evaluateAuthorization(cred.user);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Email Sign-In error:', code, err);

      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError(
          'Correo o contraseña incorrectos. Si aún no has creado tu usuario, agrégalo en Firebase Console → Authentication → Users → Add user.'
        );
      } else if (code === 'auth/invalid-email') {
        setAuthError('El formato del correo electrónico no es válido.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError(
          'Demasiados intentos fallidos. Espera unos minutos o restablece tu contraseña.'
        );
      } else if (code === 'auth/user-disabled') {
        setAuthError('Esta cuenta está deshabilitada en Firebase Authentication.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'El inicio de sesión con correo/contraseña no está activado en Firebase Console.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Error de red al conectar. Revisa tu conexión e intenta de nuevo.');
      } else {
        setAuthError(
          `No se pudo iniciar sesión${code ? ` (${code})` : ''}. Intenta de nuevo.`
        );
      }
    } finally {
      setIsSigningInEmail(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setAuthError('Escribe tu correo arriba primero para enviarte el enlace de recuperación.');
      return;
    }

    setIsSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setAuthNotice(
        `Enviamos un enlace para restablecer o crear tu contraseña a ${trimmedEmail}. Revisa tu bandeja de entrada o spam.`
      );
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/invalid-email') {
        setAuthError('El formato del correo electrónico no es válido.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Ya enviamos varios correos recientes. Espera unos minutos e intenta de nuevo.');
      } else {
        setAuthError(
          `No se pudo enviar el correo de recuperación${code ? ` (${code})` : ''}. Verifica que el usuario exista en Firebase.`
        );
      }
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setIsSigningInGoogle(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Google Sign-In error:', code, err);
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Se cerró la ventana de inicio de sesión antes de completar el acceso.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'El navegador bloqueó la ventana emergente. Usa el inicio de sesión con correo y contraseña.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `El dominio (${currentHost || 'actual'}) aún no está autorizado en Firebase para Google. Usa correo y contraseña o autorízalo en Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'El proveedor de Google no está activado en Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Error de red al conectar con Google. Revisa tu conexión.');
      } else {
        setAuthError(
          `No se pudo iniciar sesión con Google${code ? ` (${code})` : ''}. Intenta con correo y contraseña.`
        );
      }
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleSendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsSendingVerify(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(
        `Enlace de verificación enviado a ${auth.currentUser.email}. Ábrelo desde tu correo y luego pulsa "Ya verifiqué, ingresar".`
      );
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/too-many-requests') {
        setAuthError('Ya enviamos un enlace recientemente. Revisa tu bandeja o espera unos minutos.');
      } else {
        setAuthError('No se pudo enviar el enlace de verificación. Intenta nuevamente.');
      }
    } finally {
      setIsSendingVerify(false);
    }
  };

  const handleReloadVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsReloadingVerify(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      await evaluateAuthorization(auth.currentUser);
      if (!auth.currentUser.emailVerified) {
        setAuthError('Tu correo aún no aparece verificado. Abre el enlace que llegó a tu correo e intenta de nuevo.');
      }
    } catch {
      setAuthError('No se pudo actualizar el estado de verificación. Intenta nuevamente.');
    } finally {
      setIsReloadingVerify(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setAuthNotice(null);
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
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-7 sm:p-8 space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
              <Lock className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-white">
                Administración · Acceso Privado
              </h1>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Esta área es de uso exclusivo para la administración. Inicia sesión con tu cuenta autorizada para continuar.
              </p>
            </div>
          </div>

          {authError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-950/60 border border-red-800/70 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authNotice && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-950/60 border border-emerald-800/70 px-3.5 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-300">
                Correo electrónico
              </span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  Contraseña
                </span>
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={isSendingReset}
                  className="text-[11px] font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  {isSendingReset ? 'Enviando...' : '¿Olvidaste tu contraseña?'}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={isSigningInEmail || isSigningInGoogle}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow transition-colors cursor-pointer"
            >
              {isSigningInEmail ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>Iniciar sesión con correo</span>
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="mx-3 text-[11px] uppercase tracking-wider text-slate-500">
              o bien
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningInGoogle || isSigningInEmail}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow transition-colors cursor-pointer"
            >
              {isSigningInGoogle ? (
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
              className="w-full py-2 px-4 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al sitio principal</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Newly created Email/Password user whose email is authorized but not yet verified
  if (
    !user.emailVerified &&
    user.email &&
    user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
  ) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-800/60 shadow-2xl p-7 sm:p-8 space-y-5 text-center">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
              <Mail className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-white">
                Verifica tu correo electrónico
              </h1>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Por seguridad, confirma que <strong className="text-slate-200">{user.email}</strong> te pertenece antes de abrir el panel privado.
              </p>
            </div>
          </div>

          {authError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-950/60 border border-red-800/70 px-3.5 py-2.5 text-xs text-red-200 text-left">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authNotice && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-950/60 border border-emerald-800/70 px-3.5 py-2.5 text-xs text-emerald-200 text-left">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleSendVerification}
              disabled={isSendingVerify}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isSendingVerify ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enviando enlace...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>Enviar enlace de verificación</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReloadVerification}
              disabled={isReloadingVerify}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isReloadingVerify ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Comprobando...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Ya verifiqué, ingresar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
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
