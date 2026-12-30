/**
 * Config Google Sign-In nativ — fereastra nativă de alegere a contului Google,
 * fără niciun browser/URL vizibil (spre deosebire de fluxul OAuth prin
 * Supabase, care deschidea un browser pe domeniul Supabase înainte de Google).
 * Importat o singură dată, pentru efect lateral, din app/_layout.tsx.
 */
import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});
