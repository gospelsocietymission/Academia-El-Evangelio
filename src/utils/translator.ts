export type AppLanguage = 'es' | 'en';

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: new (
          options: {
            pageLanguage: string;
            includedLanguages?: string;
            autoDisplay?: boolean;
          },
          elementId: string
        ) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

const LANG_STORAGE_KEY = 'abe_lang';
const GT_SCRIPT_ID = 'google-translate-script';

function setGoogTransCookie(value: string | null) {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const hasDot = host.includes('.');

  if (value === null) {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    if (hasDot) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.${host}`;
    }
    return;
  }

  document.cookie = `googtrans=${value}; path=/; SameSite=Lax`;
  if (hasDot) {
    document.cookie = `googtrans=${value}; path=/; domain=.${host}; SameSite=Lax`;
  }
}

export function getStoredLanguage(): AppLanguage {
  if (typeof document === 'undefined') return 'es';
  const cookieMatch = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (cookieMatch && cookieMatch[1].endsWith('/en')) {
    return 'en';
  }
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en') return 'en';
  } catch {
    // Ignore storage errors
  }
  return 'es';
}

export function initGoogleTranslate() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const currentLang = getStoredLanguage();
  if (currentLang === 'en') {
    setGoogTransCookie('/es/en');
  }

  window.googleTranslateElementInit = () => {
    const container = document.getElementById('google_translate_element');
    if (!container || !window.google?.translate?.TranslateElement) return;
    if (container.childElementCount > 0) return;

    new window.google.translate.TranslateElement(
      {
        pageLanguage: 'es',
        includedLanguages: 'es,en',
        autoDisplay: false,
      },
      'google_translate_element'
    );
  };

  if (!document.getElementById(GT_SCRIPT_ID)) {
    const script = document.createElement('script');
    script.id = GT_SCRIPT_ID;
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  } else if (window.google?.translate?.TranslateElement) {
    window.googleTranslateElementInit();
  }
}

function triggerComboChange(targetLang: AppLanguage): boolean {
  const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
  if (!combo) return false;
  combo.value = targetLang;
  combo.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export function switchAppLanguage(targetLang: AppLanguage) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  try {
    localStorage.setItem(LANG_STORAGE_KEY, targetLang);
  } catch {
    // Ignore storage errors
  }
  document.documentElement.lang = targetLang;

  if (targetLang === 'es') {
    setGoogTransCookie(null);
    setGoogTransCookie('/es/es');
    triggerComboChange('es');
    window.location.reload();
    return;
  }

  setGoogTransCookie('/es/en');
  if (triggerComboChange('en')) return;

  initGoogleTranslate();

  let attempts = 0;
  const maxAttempts = 25;
  const interval = window.setInterval(() => {
    attempts += 1;
    if (triggerComboChange('en') || attempts >= maxAttempts) {
      window.clearInterval(interval);
    }
  }, 150);
}
