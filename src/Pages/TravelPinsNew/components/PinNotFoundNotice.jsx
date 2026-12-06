import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import {useTravelPin} from '../hooks/useTravelPinsApi';
import {getPinIdFromUrl} from '../utils/urlUtils';
import {Z_INDEX} from '../utils/zIndex';

// 網址帶的點後端回 404 —— 不存在,或是訪客碰到只有自己看的點(兩者後端回同一種回應) ——
// 就明講找不到,不留一片空白(決策 24vsz-1 第 18 點)。
const PinNotFoundNotice = () => {
    const intl = useIntl();
    const [pinId] = useState(() => getPinIdFromUrl());
    const [dismissed, setDismissed] = useState(false);
    const {error} = useTravelPin(pinId, {retry: false});

    if (!pinId || dismissed || error?.response?.status !== 404) return null;

    return (
        <div
            role="status"
            className="absolute top-20 inset-x-3 flex justify-center pointer-events-none lg:top-20 lg:left-6 lg:right-auto lg:w-96"
            style={{zIndex: Z_INDEX.LOCATION_ERROR_TOAST}}
        >
            <div className="pointer-events-auto w-full max-w-md flex items-center gap-2 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200 shadow-md pl-4 pr-1 py-1 text-sm text-slate-700">
                <span aria-hidden="true">🔍</span>
                <span className="flex-1">{intl.formatMessage({id: 'travel_pins.not_found'})}</span>
                <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    aria-label={intl.formatMessage({id: 'travel_pins.not_found_dismiss'})}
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

export default PinNotFoundNotice;
