-- Dashboard System: User ownership, views tracking, and active status
-- Run this migration to enable dashboard features

-- 1. Add user_id to track ownership
ALTER TABLE public.greetings 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- 2. Add views tracking columns
ALTER TABLE public.greetings 
ADD COLUMN IF NOT EXISTS views_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- 3. Create greeting_views table for detailed analytics
CREATE TABLE IF NOT EXISTS public.greeting_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  greeting_id TEXT NOT NULL REFERENCES greetings(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  viewer_ip TEXT,
  viewer_user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Enable RLS on greeting_views
ALTER TABLE public.greeting_views ENABLE ROW LEVEL SECURITY;

-- 5. Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_greetings_user_id ON greetings(user_id);
CREATE INDEX IF NOT EXISTS idx_greetings_is_active ON greetings(is_active);
CREATE INDEX IF NOT EXISTS idx_greeting_views_greeting_id ON greeting_views(greeting_id);

-- 6. RLS Policies for greetings table
-- Users can only see their own greetings
DROP POLICY IF EXISTS "Anyone can view greetings" ON public.greetings;
CREATE POLICY "Users can view own greetings" 
ON public.greetings 
FOR SELECT 
USING (auth.uid() = user_id);

-- Users can insert their own greetings
CREATE POLICY "Users can create greetings" 
ON public.greetings 
FOR INSERT 
WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Users can update their own greetings
CREATE POLICY "Users can update own greetings" 
ON public.greetings 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Users can delete their own greetings
CREATE POLICY "Users can delete own greetings" 
ON public.greetings 
FOR DELETE 
USING (auth.uid() = user_id);

-- Service role can still do everything
CREATE POLICY "Service role can manage all greetings"
ON public.greetings
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 7. RLS Policies for greeting_views
-- Anyone can insert view records
CREATE POLICY "Anyone can track views"
ON public.greeting_views
FOR INSERT
WITH CHECK (true);

-- Users can view analytics for their own greetings
CREATE POLICY "Users can view own greeting analytics"
ON public.greeting_views
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM greetings 
    WHERE greetings.id = greeting_views.greeting_id 
    AND greetings.user_id = auth.uid()
  )
);

-- 8. Create function to increment view count
CREATE OR REPLACE FUNCTION public.increment_greeting_views(p_greeting_id TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE greetings 
  SET 
    views_count = COALESCE(views_count, 0) + 1,
    last_viewed_at = NOW(),
    is_active = true
  WHERE id = p_greeting_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Create view to get dashboard summary
CREATE OR REPLACE VIEW public.greeting_dashboard_summary AS
SELECT 
  g.user_id,
  COUNT(*) FILTER (WHERE g.id IS NOT NULL) as total_greetings,
  COUNT(*) FILTER (WHERE g.is_active = true AND (g.expires_at IS NULL OR g.expires_at > NOW())) as active_greetings,
  COUNT(*) FILTER (WHERE g.is_active = false OR (g.expires_at IS NOT NULL AND g.expires_at <= NOW())) as expired_greetings,
  COALESCE(SUM(g.views_count), 0) as total_views
FROM greetings g
WHERE g.user_id IS NOT NULL
GROUP BY g.user_id;

-- 10. Add share_link column if not exists
ALTER TABLE public.greetings 
ADD COLUMN IF NOT EXISTS share_link TEXT;

-- 11. Update existing records without user_id (optional backfill)
-- Note: This will only work if there's a way to associate existing greetings with users
-- For now, we'll leave them as NULL user_id (public greetings)
