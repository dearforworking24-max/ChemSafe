// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

// ดึงค่า URL และ Key มาจากไฟล์ .env.local ที่เราเพิ่งสร้างไว้
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// ตรวจสอบว่าใส่ Key ครบไหม (กันลืม)
if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase environment variables! Check your .env.local file.");
}

// สร้างตัวเชื่อมต่อ (Client) ส่งออกไปให้ไฟล์อื่นใช้งาน
export const supabase = createClient(supabaseUrl, supabaseKey);