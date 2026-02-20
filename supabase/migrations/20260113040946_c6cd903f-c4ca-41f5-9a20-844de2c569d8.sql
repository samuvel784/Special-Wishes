-- Create greetings table
CREATE TABLE public.greetings (
  id TEXT PRIMARY KEY,
  short_code TEXT UNIQUE NOT NULL,
  occasion TEXT NOT NULL,
  title TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  messages TEXT[] DEFAULT '{}',
  password TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.greetings ENABLE ROW LEVEL SECURITY;

-- Public read access for viewing greetings (anyone with link can view)
CREATE POLICY "Anyone can view greetings" 
ON public.greetings 
FOR SELECT 
USING (true);

-- Anyone can create greetings (no auth required for MVP)
CREATE POLICY "Anyone can create greetings" 
ON public.greetings 
FOR INSERT 
WITH CHECK (true);

-- Create storage bucket for greeting media (images and music)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('greeting-media', 'greeting-media', true);

-- Allow public read access to greeting media
CREATE POLICY "Public read access for greeting media" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'greeting-media');

-- Allow anyone to upload to greeting media
CREATE POLICY "Anyone can upload greeting media" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'greeting-media');

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for automatic timestamp updates
CREATE TRIGGER update_greetings_updated_at
BEFORE UPDATE ON public.greetings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();