import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks';
import { takeAfterAuth } from '@/lib/replyApi';

/** After the Google sign-in round trip, resume where the person was (only ever /reply/<code>; validated in replyApi). */
export function PostAuthRedirect() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!user) return;
    const path = takeAfterAuth();
    if (path) navigate(path, { replace: true });
  }, [user, navigate]);
  return null;
}
