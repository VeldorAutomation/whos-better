import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';

interface UserPreferences {
  theme: 'dark' | 'light';
  language: string;
  units: 'metric' | 'imperial';
  notifications_enabled: boolean;
  haptic_enabled: boolean;
  account_visibility: string;
  friend_request_permissions: string;
}

interface PreferencesContextType {
  preferences: UserPreferences;
  loading: boolean;
  updatePreference: (key: keyof UserPreferences, value: any) => Promise<void>;
  refreshPreferences: () => Promise<void>;
}

const defaultPreferences: UserPreferences = {
  theme: 'dark',
  language: 'en',
  units: 'imperial',
  notifications_enabled: true,
  haptic_enabled: true,
  account_visibility: 'public',
  friend_request_permissions: 'everyone',
};

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);

  const loadPreferences = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setPreferences({
          theme: data.theme || 'dark',
          language: data.language || 'en',
          units: data.units || 'imperial',
          notifications_enabled: data.notifications_enabled ?? true,
          haptic_enabled: data.haptic_enabled ?? true,
          account_visibility: data.account_visibility || 'public',
          friend_request_permissions: data.friend_request_permissions || 'everyone',
        });
      } else {
        const { error: insertError } = await supabase
          .from('user_preferences')
          .insert({ user_id: user.id });

        if (insertError) throw insertError;
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreferences();
  }, [user?.id]);

  const updatePreference = async (key: keyof UserPreferences, value: any) => {
    if (!user?.id) return;

    try {
      const { error } = await supabase
        .from('user_preferences')
        .update({ [key]: value })
        .eq('user_id', user.id);

      if (error) throw error;

      setPreferences((prev) => ({ ...prev, [key]: value }));
    } catch (error) {
      console.error('Error updating preference:', error);
      throw error;
    }
  };

  const refreshPreferences = async () => {
    await loadPreferences();
  };

  return (
    <PreferencesContext.Provider
      value={{ preferences, loading, updatePreference, refreshPreferences }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}
