import { createContext, useContext } from 'react';

/**
 * loading   - entitlement not known yet: reserve space, load NOTHING
 * inactive  - signed out, or signed in without an active entitlement: ads allowed
 * active    - verified ad-free: no scripts, no iframes, no live containers
 * error     - verification failed: never grant unearned ad-free access, so ads are allowed
 */
export type AdFreeStatus = 'loading' | 'inactive' | 'active' | 'error';

export interface AdFreeState {
  status: AdFreeStatus;
  canShowAds: boolean;
  expiresAt: string | null;
  configured: boolean;
  tokenCost: number | null;
  durationDays: number | null;
  refresh: () => Promise<void>;
}

export const defaultAdFreeState: AdFreeState = {
  status: 'loading',
  canShowAds: false,
  expiresAt: null,
  configured: false,
  tokenCost: null,
  durationDays: null,
  refresh: async () => {},
};

export const AdFreeContext = createContext<AdFreeState>(defaultAdFreeState);
export const useAdFree = () => useContext(AdFreeContext);
