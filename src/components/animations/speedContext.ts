import { createContext, useContext } from 'react';

/**
 * Playback speed multiplier shared with every canvas loop. Scenes don't need to know about the
 * speed setting: useCanvasLoop reads it here. Effects receive it as a prop instead.
 */
export const AnimationSpeedContext = createContext(1);

export const useAnimationSpeed = () => useContext(AnimationSpeedContext);
