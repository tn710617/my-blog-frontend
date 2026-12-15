import React from 'react';
import {useIntl} from 'react-intl';
import useOnlineStatus from '../../../../hooks/useOnlineStatus';
import {useAuthStore, useLoginModalStore} from '../../../../stores';
import {useOfflineQueueStore} from '../../offline/offlineQueueStore';
import {isStale, STALE_AFTER_DAYS} from '../../offline/queueEntry';
import {SECONDARY} from './offlineClass';

const PendingQueueStatus = () => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const online = useOnlineStatus();
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const setShowLoginModal = useLoginModalStore((s) => s.setShowLoginModal);
    const entries = useOfflineQueueStore((s) => s.entries);
    const sending = useOfflineQueueStore((s) => s.sending);
    const authNeeded = useOfflineQueueStore((s) => s.authNeeded);

    if (entries.length === 0) return null;
    const staleCount = entries.filter((entry) => isStale(entry)).length;
    const failed = entries.some((entry) => entry.error);
    const needLogin = authNeeded || !isLoggedIn;

    return (
        <div className="space-y-1">
            <p role="status" className="text-sm text-slate-700">
                {sending ? t('travel_pins.offline.sending')
                    : failed && online && !needLogin ? t('travel_pins.offline.send_failed')
                        : t('travel_pins.offline.saved_on_device')}
            </p>
            {staleCount > 0 && (
                <p role="alert" data-testid="pending-stale-warning"
                   className="flex items-start gap-2 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">
                    <span aria-hidden="true">⏰</span>
                    <span>{t('travel_pins.offline.stale_warning', {count: staleCount, days: STALE_AFTER_DAYS})}</span>
                </p>
            )}
            {needLogin && (
                <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">
                    <span className="flex-1">{t('travel_pins.offline.login_needed')}</span>
                    <button type="button" onClick={() => setShowLoginModal(true)} className={SECONDARY}>
                        {t('travel_pins.offline.login_button')}
                    </button>
                </div>
            )}
        </div>
    );
};

export default PendingQueueStatus;
