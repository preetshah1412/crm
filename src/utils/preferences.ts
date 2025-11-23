import type { Theme, Language } from '@/types/preferences';

const PREFERENCES_STORAGE_KEY = 'crm_preferences';

export interface StoredPreferences {
  theme?: Theme;
  language?: Language;
  email_notifications?: boolean;
  push_notifications?: boolean;
}

export const getStoredPreferences = (): StoredPreferences => {
  try {
    const stored = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

export const setStoredPreferences = (prefs: StoredPreferences): void => {
  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch (error) {
    console.error('Failed to save preferences:', error);
  }
};

export const applyTheme = (theme: Theme): void => {
  const root = document.documentElement;
  
  if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

