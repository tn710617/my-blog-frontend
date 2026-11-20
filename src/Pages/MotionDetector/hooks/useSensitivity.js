import { useState, useCallback } from 'react';

// 靈敏度記在這支手機的瀏覽器裡,下次開頁沿用(票 28vsz)。存不了或讀到不合理的值時照常以 100% 運作。
// 行為由 __tests__/MotionDetectorPage.test.js 守。
export const SENSITIVITY_STORAGE_KEY = 'motion-detector-sensitivity';
export const SENSITIVITY_MIN = 0.5;
export const SENSITIVITY_MAX = 5;
export const SENSITIVITY_STEP = 0.05;
export const SENSITIVITY_DEFAULT = 1;

const isUsable = (value) =>
  Number.isFinite(value) && value >= SENSITIVITY_MIN && value <= SENSITIVITY_MAX;

const readStored = () => {
  try {
    const raw = window.localStorage.getItem(SENSITIVITY_STORAGE_KEY);
    const value = raw === null ? NaN : Number(raw);
    return isUsable(value) ? value : SENSITIVITY_DEFAULT;
  } catch {
    return SENSITIVITY_DEFAULT;
  }
};

const store = (value) => {
  try {
    window.localStorage.setItem(SENSITIVITY_STORAGE_KEY, String(value));
  } catch {
    // 存不了(私密瀏覽、空間滿):這一次照常用,下次開頁回到 100%
  }
};

const useSensitivity = () => {
  const [sensitivity, setSensitivityState] = useState(readStored);

  const setSensitivity = useCallback((next) => {
    const value = Number(next);
    if (!isUsable(value)) {
      return;
    }
    setSensitivityState(value);
    store(value);
  }, []);

  const resetSensitivity = useCallback(() => setSensitivity(SENSITIVITY_DEFAULT), [setSensitivity]);

  return { sensitivity, setSensitivity, resetSensitivity };
};

export default useSensitivity;
