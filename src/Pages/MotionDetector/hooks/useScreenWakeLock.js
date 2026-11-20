import { useEffect } from 'react';

/**
 * 偵測中保持螢幕亮著(票 28vsz):手機平放床上時,螢幕自動鎖定會讓瀏覽器停掉這一頁,
 * 不偵測也不出聲。active 為 true 時要一把螢幕保持亮著的鎖,變回 false(停用)或離開頁面時放掉。
 * 頁面切到背景時瀏覽器會自己放掉這把鎖,所以偵測中回到前景要再要一次。
 * 不支援的瀏覽器、或要不到(例如省電模式)時什麼都不做,偵測照常。
 * 行為由 __tests__/MotionDetectorPage.test.js 守。
 */
const useScreenWakeLock = (active) => {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') {
      return undefined;
    }
    const wakeLock = navigator.wakeLock;
    if (!wakeLock || typeof wakeLock.request !== 'function') {
      return undefined;
    }

    let stopped = false;
    let sentinel = null;

    const release = (lock) => {
      try {
        Promise.resolve(lock?.release?.()).catch(() => {});
      } catch {
        // 放不掉就算了,瀏覽器在頁面切到背景時也會放
      }
    };

    const acquire = () => {
      try {
        Promise.resolve(wakeLock.request('screen'))
          .then((lock) => {
            if (stopped) {
              release(lock);
              return;
            }
            sentinel = lock;
          })
          .catch((err) => console.warn('Screen wake lock request failed:', err));
      } catch (err) {
        console.warn('Screen wake lock request failed:', err);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquire();
      }
    };

    acquire();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      release(sentinel);
      sentinel = null;
    };
  }, [active]);
};

export default useScreenWakeLock;
