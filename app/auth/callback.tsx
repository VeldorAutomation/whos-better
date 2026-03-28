import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const token_hash = params.token_hash as string;
      const type = params.type as string;

      if (!token_hash || type !== 'signup') {
        setError('Invalid verification link');
        setTimeout(() => router.replace('/auth/sign-in'), 3000);
        return;
      }

      try {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          token_hash,
          type: 'signup',
        });

        if (verifyError) {
          console.error('Verification error:', verifyError);
          setError('Verification failed. Please try again or request a new code.');
          setTimeout(() => router.replace('/auth/sign-in'), 3000);
          return;
        }

        router.replace('/');
      } catch (err) {
        console.error('Callback error:', err);
        setError('An error occurred during verification.');
        setTimeout(() => router.replace('/auth/sign-in'), 3000);
      }
    };

    handleCallback();
  }, [params]);

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.subText}>Redirecting...</Text>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color="#0066ff" />
          <Text style={styles.text}>Verifying your email...</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  text: {
    color: '#fff',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },
  errorText: {
    color: '#ff4444',
    fontSize: 18,
    marginBottom: 12,
    textAlign: 'center',
  },
  subText: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
  },
});
