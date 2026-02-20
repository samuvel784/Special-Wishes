-- Add images and music_url columns to store media URLs
ALTER TABLE public.greetings 
ADD COLUMN IF NOT EXISTS images text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS music_url text;