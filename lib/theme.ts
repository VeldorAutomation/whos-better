export const lightTheme = {
  background: '#ffffff',
  backgroundSecondary: '#f5f5f5',
  backgroundTertiary: '#e8e8e8',
  text: '#000000',
  textSecondary: '#666666',
  textTertiary: '#999999',
  border: '#e0e0e0',
  primary: '#2563eb',
  error: '#ef4444',
  success: '#22c55e',
  warning: '#f59e0b',
};

export const darkTheme = {
  background: '#0a0a0a',
  backgroundSecondary: '#1a1a1a',
  backgroundTertiary: '#2a2a2a',
  text: '#ffffff',
  textSecondary: '#888888',
  textTertiary: '#666666',
  border: '#333333',
  primary: '#2563eb',
  error: '#ef4444',
  success: '#22c55e',
  warning: '#f59e0b',
};

export type Theme = typeof darkTheme;

export function getTheme(themeName: 'light' | 'dark'): Theme {
  return themeName === 'light' ? lightTheme : darkTheme;
}
