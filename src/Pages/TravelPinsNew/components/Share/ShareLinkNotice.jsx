import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import {useSharedContent} from '../../../../APIs/travel-pins';
import {Z_INDEX} from '../../utils/zIndex';

// 網址帶的非公開連結不存在或已關掉(後端兩者回同一個 404)時,明講失效;地圖頁其餘照一般訪客(決策 24vsz-1 第 19 點)。
// 外觀與 PinNotFoundNotice 同一套。
const ShareLinkNotice = () => {
    const intl = useIntl();
    const [dismissed, setDismissed] = useState(false);
    const {error} = useSharedContent();

    if (dismissed || error?.response?.status !== 404) return null;

    return (
        <div
            role="status"
            className="absolute top-20 inset-x-3 flex justify-center pointer-events-none lg:top-20 lg:left-6 lg:right-auto lg:w-96"
            style={{zIndex: Z_INDEX.LOCATION_ERROR_TOAST}}
        >
            <div className="pointer-events-auto w-full max-w-md flex items-center gap-2 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200 shadow-md pl-4 pr-1 py-1 text-sm text-slate-700">
                <span aria-hidden="true">🔗</span>
                <span className="flex-1">{intl.formatMessage({id: 'travel_pins.share.invalid'})}</span>
                <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    aria-label={intl.formatMessage({id: 'travel_pins.share.invalid_dismiss'})}
                    className="w-11 h-11 flex items-center justify-center rounded-lg text-slate-500 select-none hover:bg-slate-100 active:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M18 6 6 18M6 6l12 12"/>
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default ShareLinkNotice;
