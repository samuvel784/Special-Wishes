import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * React Router keeps the previous scroll offset on client-side navigation, so opening a card from
 * halfway down a list would land halfway down the next page. This resets to the top on every path
 * change (but not on query-string changes such as personalising a library link).
 */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Do not let the browser restore a saved offset on back/forward within the SPA.
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
