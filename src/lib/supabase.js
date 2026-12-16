
// Supabase istemcisini projeye dahil ediyoruz.
import { createClient } from '@supabase/supabase-js';

// Supabase proje adresini ve API anahtarını .env dosyasından alıyoruz.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Gerekli bağlantı bilgileri yoksa açık bir hata veriyoruz.
if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Supabase bağlantı bilgileri bulunamadı. Proje ana dizinindeki .env dosyasını kontrol et.'
  );
}

// Supabase bağlantısını oluşturuyoruz.
export const supabase = createClient(supabaseUrl, supabaseKey);
