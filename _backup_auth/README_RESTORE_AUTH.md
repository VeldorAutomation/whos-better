# Authentication Backup and Restoration Guide

## What Was Changed

Authentication and onboarding have been **temporarily disabled** to allow you to work directly on the main app interface. All auth-related code has been safely backed up and can be restored later.

## Changes Made

### 1. Files Backed Up
All authentication files are saved in this `_backup_auth/` directory:
- `auth/` folder (sign-in.tsx, sign-up.tsx, verify-email.tsx)
- `onboarding.tsx`

### 2. Modified Files

#### `app/index.tsx`
- Removed authentication checks
- Now routes directly to `/(tabs)` on startup
- No longer checks for session or profile

#### `contexts/AuthContext.tsx`
- Added mock user data (mockUser and mockProfile)
- Disabled the `useEffect` that loads real authentication
- App now starts with a fake logged-in user

## Current Behavior

When you open the app now:
1. ✅ App loads instantly (no auth loading)
2. ✅ Routes directly to main tabs
3. ✅ Uses mock user: `TestUser` with email `test@example.com`
4. ✅ All user-dependent features work with mock data

## How to Restore Authentication

When you're ready to restore the login and onboarding flow:

### Step 1: Restore index.tsx

Replace the content of `app/index.tsx` with:

```typescript
import { useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export default function Index() {
  const router = useRouter();
  const { session, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      console.log('Index routing - session:', !!session, 'profile:', !!profile);
      if (!session) {
        console.log('No session - routing to sign-up');
        router.replace('/auth/sign-up');
      } else if (profile) {
        console.log('Has profile - routing to tabs');
        router.replace('/(tabs)');
      } else {
        console.log('Has session but no profile - routing to onboarding');
        router.replace('/onboarding');
      }
    } else {
      console.log('Auth still loading...');
    }
  }, [session, profile, loading]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#fff" />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#888',
    marginTop: 16,
    fontSize: 16,
  },
});
```

### Step 2: Restore AuthContext.tsx

In `contexts/AuthContext.tsx`:

1. **Remove the mock data** (lines 33-53):
   - Remove `mockUser` constant
   - Remove `mockProfile` constant

2. **Update the state initialization** (lines 55-58):
   ```typescript
   const [session, setSession] = useState<Session | null>(null);
   const [user, setUser] = useState<User | null>(null);
   const [profile, setProfile] = useState<Profile | null>(null);
   const [loading, setLoading] = useState(true);
   ```

3. **Uncomment the useEffect** (lines 114-143):
   - Remove the multi-line comment `/*` and `*/`
   - Remove the log message about bypassing auth
   - The real authentication logic will be restored

### Step 3: Copy Auth Files Back

```bash
cp -r _backup_auth/auth app/
cp _backup_auth/onboarding.tsx app/onboarding/index.tsx
```

### Step 4: Test the Restored Flow

1. Clear browser cache
2. Reload the app
3. You should see: Sign-up → Email Verification → Onboarding → Main App

## Mock User Data

The temporary mock user has these properties:
- **User ID**: `mock-user-id`
- **Email**: `test@example.com`
- **Username**: `TestUser`
- **Level**: 1
- **XP**: 0
- **League**: bronze
- **Streak**: 0 days

This allows all app features to work normally without requiring authentication.

## Notes

- All your authentication work is preserved in this backup folder
- The Supabase email templates are still configured
- Database migrations are unchanged
- When restored, authentication will work exactly as before
