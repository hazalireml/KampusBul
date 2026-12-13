
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const unavailable = async () => ({
  error: new Error('Giriş ve kayıt için Supabase ayarları gerekli. Yerel modda ilanları kullanabilirsin.'),
});

const guest = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: unavailable,
    signUp: unavailable,
  },
};

export const supabase = import.meta.env.DEV && (!supabaseUrl || !supabaseKey)
  ? guest
  : createClient(supabaseUrl, supabaseKey);

