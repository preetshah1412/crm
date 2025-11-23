import { useState, useEffect } from 'react';
import { Moon, Sun, Monitor, Bell, Mail, Globe } from 'lucide-react';

import { useCurrentUser } from '@/hooks/useCurrentUser';
import { supabase } from '@/api/supabaseClient';
import Toggle from '@/components/settings/Toggle';
import { getStoredPreferences, setStoredPreferences, applyTheme } from '@/utils/preferences';
import type { Theme, Language } from '@/types/preferences';
import { toast } from '@/utils/toast';

const PreferencesPage = () => {
  const { profile } = useCurrentUser();
  const [theme, setTheme] = useState<Theme>('light');
  const [language, setLanguage] = useState<Language>('en');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Load preferences from localStorage
    const stored = getStoredPreferences();
    if (stored.theme) {
      setTheme(stored.theme);
      applyTheme(stored.theme);
    }
    if (stored.language) setLanguage(stored.language);
    if (stored.email_notifications !== undefined) setEmailNotifications(stored.email_notifications);
    if (stored.push_notifications !== undefined) setPushNotifications(stored.push_notifications);

    // Also try to load from database
    if (profile) {
      void loadPreferencesFromDB();
    }
  }, [profile]);

  const loadPreferencesFromDB = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setTheme(data.theme);
        setLanguage(data.language);
        setEmailNotifications(data.email_notifications);
        setPushNotifications(data.push_notifications);
        applyTheme(data.theme);
      }
    } catch (err) {
      console.error('Failed to load preferences:', err);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    setIsSaving(true);
    try {
      // Save to localStorage
      setStoredPreferences({
        theme,
        language,
        email_notifications: emailNotifications,
        push_notifications: pushNotifications,
      });

      // Save to database
      const { error } = await supabase
        .from('user_preferences')
        .upsert(
          {
            user_id: profile.id,
            theme,
            language,
            email_notifications: emailNotifications,
            push_notifications: pushNotifications,
          },
          { onConflict: 'user_id' }
        );

      if (error) throw error;

      applyTheme(theme);

      toast.success({
        title: 'Preferences saved',
        description: 'Your preferences have been updated.',
      });
    } catch (err) {
      toast.error({
        title: 'Failed to save preferences',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    applyTheme(newTheme);
  };

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Preferences</h1>
        <p className="text-sm text-slate-500">Customize your experience and notification settings.</p>
      </header>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Theme */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-3">Theme</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleThemeChange('light')}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                theme === 'light'
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sun className="h-4 w-4" />
              Light
            </button>
            <button
              type="button"
              onClick={() => handleThemeChange('dark')}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                theme === 'dark'
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => handleThemeChange('system')}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                theme === 'system'
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Monitor className="h-4 w-4" />
              System
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="mb-6">
          <label htmlFor="language" className="block text-sm font-medium text-slate-700 mb-2">
            <Globe className="inline h-4 w-4 mr-2" />
            Language
          </label>
          <select
            id="language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="mr">Marathi</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">Language selection is a placeholder for future multilingual support.</p>
        </div>

        {/* Notifications */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-3">
            <Bell className="inline h-4 w-4 mr-2" />
            Notifications
          </label>
          <div className="space-y-3">
            <Toggle
              checked={emailNotifications}
              onChange={setEmailNotifications}
              label="Email notifications"
            />
            <Toggle
              checked={pushNotifications}
              onChange={setPushNotifications}
              label="Push notifications (coming soon)"
              disabled={true}
            />
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-end pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </section>
  );
};

export default PreferencesPage;

