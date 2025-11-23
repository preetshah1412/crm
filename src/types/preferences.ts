export type Theme = 'light' | 'dark' | 'system';
export type Language = 'en' | 'hi' | 'mr'; // English, Hindi, Marathi

export interface UserPreferences {
  id: string;
  user_id: string;
  theme: Theme;
  language: Language;
  email_notifications: boolean;
  push_notifications: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface UserPreferencesUpdateInput {
  theme?: Theme;
  language?: Language;
  email_notifications?: boolean;
  push_notifications?: boolean;
}

