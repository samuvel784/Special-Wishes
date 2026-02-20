-- =====================================================
-- SUBSCRIPTION SYSTEM FOR SPECIAL WISHES
-- Comprehensive token-based subscription management
-- =====================================================

-- 1. CREATE profiles TABLE (if not exists)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  tokens INTEGER DEFAULT 0 NOT NULL,
  last_payment_id TEXT,
  subscription_active BOOLEAN DEFAULT FALSE,
  subscription_started_at TIMESTAMPTZ,
  total_greetings_created INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CREATE payments TABLE (track all payments)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id TEXT UNIQUE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  tokens_purchased INTEGER NOT NULL,
  payment_status TEXT DEFAULT 'pending',
  payment_gateway TEXT DEFAULT 'cashfree',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  verified_at TIMESTAMPTZ
);

-- 3. CREATE token_transactions TABLE (audit trail)
CREATE TABLE IF NOT EXISTS public.token_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL, -- 'purchase', 'deduct', 'refund'
  amount INTEGER NOT NULL, -- positive for add, negative for deduct
  balance_after INTEGER NOT NULL,
  greeting_id UUID,
  order_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. UPDATE greetings TABLE (add user_id if missing)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'greetings' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.greetings 
    ADD COLUMN user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_profiles_tokens ON public.profiles(tokens);
CREATE INDEX IF NOT EXISTS idx_profiles_subscription ON public.profiles(subscription_active);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(payment_status);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_token_transactions_user_id ON public.token_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_greetings_user_id ON public.greetings(user_id);

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Profiles: Users can view and update their own profile
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Service role can do anything (for backend operations)
CREATE POLICY "Service role full access profiles" ON public.profiles
  FOR ALL TO service_role USING (true);

-- Payments: Users can view their own payments
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payments" ON public.payments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role full access payments" ON public.payments
  FOR ALL TO service_role USING (true);

-- Token Transactions: Users can view their own transactions
ALTER TABLE public.token_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions" ON public.token_transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role full access transactions" ON public.token_transactions
  FOR ALL TO service_role USING (true);

-- Greetings: Users can manage their own greetings
CREATE POLICY "Users can view own greetings" ON public.greetings
  FOR SELECT USING (auth.uid() = user_id OR true); -- Public can view via short_code

CREATE POLICY "Users can insert own greetings" ON public.greetings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own greetings" ON public.greetings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own greetings" ON public.greetings
  FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTION: Deduct Tokens (Secure)
-- =====================================================
CREATE OR REPLACE FUNCTION deduct_tokens_secure(
  user_id UUID,
  amount_to_deduct INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_tokens INTEGER;
  new_balance INTEGER;
BEGIN
  -- Lock the row to prevent concurrent deductions
  SELECT tokens INTO current_tokens
  FROM public.profiles
  WHERE id = user_id
  FOR UPDATE;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Check if enough tokens
  IF current_tokens < amount_to_deduct THEN
    RETURN FALSE;
  END IF;

  -- Calculate new balance
  new_balance := current_tokens - amount_to_deduct;

  -- Update user tokens
  UPDATE public.profiles
  SET tokens = new_balance,
      updated_at = NOW()
  WHERE id = user_id;

  -- Record transaction
  INSERT INTO public.token_transactions (
    user_id,
    transaction_type,
    amount,
    balance_after
  ) VALUES (
    user_id,
    'deduct',
    -amount_to_deduct,
    new_balance
  );

  RETURN TRUE;
END;
$$;

-- =====================================================
-- FUNCTION: Add Tokens (After Payment)
-- =====================================================
CREATE OR REPLACE FUNCTION add_tokens_after_payment(
  p_user_id UUID,
  p_tokens INTEGER,
  p_order_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_tokens INTEGER;
  new_balance INTEGER;
BEGIN
  -- Get current tokens
  SELECT tokens INTO current_tokens
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Calculate new balance
  new_balance := current_tokens + p_tokens;

  -- Update user tokens and activate subscription
  UPDATE public.profiles
  SET 
    tokens = new_balance,
    last_payment_id = p_order_id,
    subscription_active = TRUE,
    subscription_started_at = COALESCE(subscription_started_at, NOW()),
    updated_at = NOW()
  WHERE id = p_user_id;

  -- Record transaction
  INSERT INTO public.token_transactions (
    user_id,
    transaction_type,
    amount,
    balance_after,
    order_id
  ) VALUES (
    p_user_id,
    'purchase',
    p_tokens,
    new_balance,
    p_order_id
  );

  RETURN TRUE;
END;
$$;

-- =====================================================
-- FUNCTION: Check Token Balance
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_tokens(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_tokens INTEGER;
BEGIN
  SELECT tokens INTO user_tokens
  FROM public.profiles
  WHERE id = p_user_id;

  RETURN COALESCE(user_tokens, 0);
END;
$$;

-- =====================================================
-- FUNCTION: Auto-create profile on signup
-- =====================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Create trigger for auto profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- FUNCTION: Update greetings count after creation
-- =====================================================
CREATE OR REPLACE FUNCTION increment_greetings_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.profiles
  SET total_greetings_created = total_greetings_created + 1
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$;

-- Create trigger for greeting count
DROP TRIGGER IF EXISTS on_greeting_created ON public.greetings;
CREATE TRIGGER on_greeting_created
  AFTER INSERT ON public.greetings
  FOR EACH ROW
  EXECUTE FUNCTION increment_greetings_count();

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.payments TO service_role;
GRANT ALL ON public.token_transactions TO service_role;
GRANT ALL ON public.greetings TO service_role;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION deduct_tokens_secure TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION add_tokens_after_payment TO service_role;
GRANT EXECUTE ON FUNCTION get_user_tokens TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION handle_new_user TO service_role;
GRANT EXECUTE ON FUNCTION increment_greetings_count TO service_role;

-- =====================================================
-- SAMPLE DATA (Optional - for testing)
-- =====================================================
-- You can add test data here if needed

COMMENT ON TABLE public.profiles IS 'User profiles with token balance and subscription status';
COMMENT ON TABLE public.payments IS 'Payment history for token purchases';
COMMENT ON TABLE public.token_transactions IS 'Audit trail for all token operations';
COMMENT ON FUNCTION deduct_tokens_secure IS 'Securely deduct tokens from user balance';
COMMENT ON FUNCTION add_tokens_after_payment IS 'Add tokens after successful payment verification';
