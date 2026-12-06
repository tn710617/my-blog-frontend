import React from 'react';
import { useIntl } from 'react-intl';
import { Z_INDEX } from '../utils/zIndex';

/**
 * 貓掌鈕:開新增地圖點的表單。手機寬以手機定位、電腦寬以地圖畫面中心(決策 24vsz-1 第 2 點,位置由 index.jsx 決定);
 * 定位中顯示轉圈、不能連按。
 */
const PlacePinButton = ({ onPlacePin, disabled = false, isLocating = false }) => {
  const intl = useIntl();
  const inactive = disabled || isLocating;
  const label = isLocating
    ? intl.formatMessage({ id: 'travel_pins.form.locating' })
    : intl.formatMessage({ id: 'travel_pins.place_pin_here', defaultMessage: 'Drop pin at current view' });

  return (
    <button
      type="button"
      onClick={onPlacePin}
      disabled={inactive}
      aria-busy={isLocating || undefined}
      className={`
        absolute bottom-24 right-4 lg:right-6 w-16 h-16 rounded-2xl select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500
        backdrop-blur-sm border transition-all duration-300 ease-out
        ${isLocating
          ? 'bg-orange-400/90 border-orange-300/60 text-white cursor-wait shadow-md shadow-orange-900/20'
          : disabled
          ? 'bg-purple-300/70 border-purple-200/60 text-white cursor-not-allowed shadow-md shadow-purple-900/15'
          : 'bg-gradient-to-br from-purple-500/90 to-indigo-600/90 border-purple-300/70 text-white hover:from-purple-400/95 hover:to-indigo-500/95 hover:border-purple-200/80 hover:scale-105 hover:shadow-lg hover:-translate-y-0.5 shadow-md shadow-purple-900/25'
        }
        active:scale-95 active:translate-y-0
      `}
      style={{ zIndex: Z_INDEX.GPS_BUTTON + 1 }}
      title={label}
      aria-label={label}
    >
      <div className="flex items-center justify-center relative">
        {isLocating ? (
          <div className="relative" aria-hidden="true">
            <div className="animate-spin w-6 h-6 border-2 border-white/60 border-t-white rounded-full"></div>
            <div className="absolute inset-0 animate-ping w-6 h-6 border border-white/40 rounded-full"></div>
          </div>
        ) : (
        <svg
          width="26"
          height="26"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-sm"
          aria-hidden="true"
        >
          <path
            d="M32 36c-7 0-14 5.5-14 12.5S25 60 32 60s14-5.5 14-11.5S39 36 32 36Z"
            fill="white"
            fillOpacity="0.95"
          />
          <path
            d="M21 26c0-4 2.8-7 6-7s6 3 6 7-2.8 7-6 7-6-3-6-7Zm-9 4c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5S18.8 35 17 35s-5-2.5-5-5Zm34-4c0-4-2.8-7-6-7s-6 3-6 7 2.8 7 6 7 6-3 6-7Zm9 4c0-3-2.2-5.5-5-5.5s-5 2.5-5 5.5S40.2 35 42 35s5-2.5 5-5Z"
            fill="white"
            fillOpacity="0.95"
          />
          <path
            d="M32 36c-7 0-14 5.5-14 12.5S25 60 32 60s14-5.5 14-11.5S39 36 32 36Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M21 26c0-4 2.8-7 6-7s6 3 6 7-2.8 7-6 7-6-3-6-7Zm-9 4c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5S18.8 35 17 35s-5-2.5-5-5Zm34-4c0-4-2.8-7-6-7s-6 3-6 7 2.8 7 6 7 6-3 6-7Zm9 4c0-3-2.2-5.5-5-5.5s-5 2.5-5 5.5S40.2 35 42 35s5-2.5 5-5Z"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
        )}
        <div
          className={`absolute inset-0 rounded-2xl transition-opacity duration-300 ${
            disabled
              ? 'bg-gradient-radial from-purple-200/20 to-transparent opacity-70'
              : 'bg-gradient-radial from-purple-200/25 to-transparent opacity-0 hover:opacity-100'
          }`}
        />
      </div>
    </button>
  );
};

export default PlacePinButton;
