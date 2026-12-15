import React from 'react';
import {useIntl} from 'react-intl';

// 離線時照片的位置不載遠端的圖(載不到會是破圖),寫著離線;完整的說明給報讀與滑鼠停留(決策 24vsz-1 第 25 點)
const OfflinePhotoThumb = ({className = ''}) => {
    const intl = useIntl();
    const message = intl.formatMessage({id: 'travel_pins.offline.photos_unavailable'});
    return (
        <span data-testid="offline-photo-thumb" title={message}
              className={`flex shrink-0 flex-col items-center justify-center bg-slate-100 text-slate-500 ${className}`}>
            <span aria-hidden="true">📴</span>
            <span aria-hidden="true" className="text-[10px] font-semibold leading-tight">
                {intl.formatMessage({id: 'travel_pins.offline.photo_offline_short'})}
            </span>
            <span className="sr-only">{message}</span>
        </span>
    );
};

export default OfflinePhotoThumb;
