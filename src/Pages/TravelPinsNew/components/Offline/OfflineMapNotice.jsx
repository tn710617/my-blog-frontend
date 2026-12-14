import React from 'react';
import {useIntl} from 'react-intl';
import useOnlineStatus from '../../../../hooks/useOnlineStatus';
import {Z_INDEX} from '../../utils/zIndex';

// 沒有網路時地圖底圖可能載不出來,只說一行、不蓋住清單與浮動按鈕(決策 24vsz-1 第 25 點)
const OfflineMapNotice = () => {
    const intl = useIntl();
    const online = useOnlineStatus();
    if (online) return null;

    return (
        <div className="absolute top-[4.25rem] inset-x-3 flex justify-center pointer-events-none lg:top-[4.5rem] lg:left-6 lg:right-auto lg:w-96"
             style={{zIndex: Z_INDEX.LOCATION_ERROR_TOAST}}>
            <p role="status" data-testid="offline-map-notice"
               className="pointer-events-auto w-full max-w-md flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-800/90 px-4 py-2 text-sm text-white shadow-md">
                <span aria-hidden="true">📴</span>
                <span>{intl.formatMessage({id: 'travel_pins.offline.map_notice'})}</span>
            </p>
        </div>
    );
};

export default OfflineMapNotice;
