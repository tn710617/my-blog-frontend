import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import {useAuthStore} from '../../../../stores';
import {ICON_BUTTON} from './offlineClass';

const DISMISSED_KEY = 'travel_pins_install_hint_dismissed';

export const isStandalone = () => {
    try {
        if (window.navigator.standalone === true) return true;
        return !!window.matchMedia?.('(display-mode: standalone)')?.matches;
    } catch {
        return false;
    }
};

const readDismissed = () => {
    try {
        return window.localStorage.getItem(DISMISSED_KEY) === '1';
    } catch {
        return false;
    }
};

// 加到主畫面使用,排隊的東西比較不會被瀏覽器清掉;只提醒登入的管理者,關掉就不再提醒(決策 24vsz-1 第 25 點)
const InstallHint = () => {
    const intl = useIntl();
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const [dismissed, setDismissed] = useState(readDismissed);
    const [standalone] = useState(isStandalone);

    if (!isLoggedIn || standalone || dismissed) return null;

    const dismiss = () => {
        try {
            window.localStorage.setItem(DISMISSED_KEY, '1');
        } catch {
            // 存不了就只在這次打開期間不再顯示(決策 24vsz-1 第 25 點)
        }
        setDismissed(true);
    };

    return (
        <section data-testid="install-hint" aria-label={intl.formatMessage({id: 'travel_pins.offline.install_hint_label'})}
                 className="shrink-0 border-b border-sky-200 bg-sky-50 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))]">
            <div className="mx-auto flex max-w-3xl items-center gap-2 py-1">
                <span aria-hidden="true" className="text-lg">📲</span>
                <p className="flex-1 py-1 text-sm text-sky-900">{intl.formatMessage({id: 'travel_pins.offline.install_hint'})}</p>
                <button type="button" onClick={dismiss} className={ICON_BUTTON}
                        aria-label={intl.formatMessage({id: 'travel_pins.offline.install_hint_dismiss'})}>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M18 6 6 18M6 6l12 12"/>
                    </svg>
                </button>
            </div>
        </section>
    );
};

export default InstallHint;
