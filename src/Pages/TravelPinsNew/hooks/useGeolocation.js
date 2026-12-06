import { useState } from 'react';
import { useIntl } from 'react-intl';

/**
 * Custom hook for handling geolocation functionality
 * Manages GPS location fetching, loading states, and error handling
 */
export const useGeolocation = () => {
  const intl = useIntl();
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);

  /**
   * Get user's current location and execute callback with coordinates
   * @param {Function} onSuccess - Callback function that receives { latitude, longitude }
   * @param {Object} options - Optional geolocation options
   */
  const getCurrentLocation = (onSuccess, options = {}) => {
    if (!navigator.geolocation) {
      setLocationError(intl.formatMessage({ id: 'travel_pins.location.not_supported' }));
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000 // 30 seconds cache
    };

    const geolocationOptions = { ...defaultOptions, ...options };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        
        setIsLocating(false);
        setLocationError(null);
        
        if (onSuccess) {
          onSuccess({ latitude, longitude });
        }
      },
      (error) => {
        console.error('📍 Geolocation error:', error);
        setIsLocating(false);
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError(intl.formatMessage({ id: 'travel_pins.location.permission_denied' }));
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError(intl.formatMessage({ id: 'travel_pins.location.position_unavailable' }));
            break;
          case error.TIMEOUT:
            setLocationError(intl.formatMessage({ id: 'travel_pins.location.timeout' }));
            break;
          default:
            setLocationError(intl.formatMessage({ id: 'travel_pins.location.unknown_error' }));
            break;
        }
      },
      geolocationOptions
    );
  };

  /**
   * Clear the current location error
   */
  const clearLocationError = () => {
    setLocationError(null);
  };

  return {
    isLocating,
    locationError,
    getCurrentLocation,
    clearLocationError
  };
};
const LOCATE_OPTIONS = {enableHighAccuracy: true, timeout: 10000, maximumAge: 30000};

/**
 * 問一次手機定位,拿到回 {latitude, longitude},拿不到(被拒絕、逾時、裝置不支援)回 null —— 不顯示錯誤,
 * 由呼叫的人決定退路(貓掌鈕退回地圖畫面中心,決策 24vsz-1 第 2 點)。瀏覽器若一直不回呼叫
 * (例如定位權限的詢問被晾著),逾時再多等兩秒(下面的 guard 計時器)也當成拿不到,表單照樣以退路打開。
 */
export const locateOnce = (options = {}) => new Promise((resolve) => {
  const geolocation = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
  if (!geolocation?.getCurrentPosition) {
    resolve(null);
    return;
  }
  const settings = {...LOCATE_OPTIONS, ...options};
  let settled = false;
  const finish = (value) => {
    if (settled) return;
    settled = true;
    clearTimeout(guard);
    resolve(value);
  };
  const guard = setTimeout(() => finish(null), settings.timeout + 2000);
  try {
    geolocation.getCurrentPosition(
      (position) => finish({latitude: position.coords.latitude, longitude: position.coords.longitude}),
      () => finish(null),
      settings,
    );
  } catch {
    finish(null);
  }
});
