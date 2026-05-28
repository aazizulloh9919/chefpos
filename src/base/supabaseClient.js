import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://omnojgomzflbwpyjkivb.supabase.co'; // Замените на ваш URL
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9tbm9qZ29temZsYndweWpraXZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNTEwMzEsImV4cCI6MjA5MzYyNzAzMX0.ZJe5SohczpLwLIlLReui0389jdVA6qrvUp0z3v_05Eg'; // Замените на ваш anon key

export const supabase = createClient(supabaseUrl, supabaseAnonKey);