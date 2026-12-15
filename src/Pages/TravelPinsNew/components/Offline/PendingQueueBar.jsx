import React from 'react';
import {useIntl} from 'react-intl';
import {useModalStore} from '../../stores/modalStore';
import {useOfflineQueueStore} from '../../offline/offlineQueueStore';
import SendNowButton from './SendNowButton';
import PendingQueueStatus from './PendingQueueStatus';
import {FOCUS} from './offlineClass';

// 地圖頁上固定看得到還有幾筆只在這台裝置裡;零筆不畫(決策 24vsz-1 第 25 點)
const PendingQueueBar = () => {
    const intl = useIntl();
    const count = useOfflineQueueStore((s) => s.entries.length);
    const openModal = useModalStore((s) => s.openModal);

    if (count === 0) return null;

    return (
        <section data-testid="pending-queue-bar" aria-label={intl.formatMessage({id: 'travel_pins.offline.queue_title'})}
                 className="shrink-0 border-b border-amber-200 bg-amber-50 py-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
            <div className="mx-auto flex max-w-3xl flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => openModal('pending')}
                            className={`inline-flex min-h-11 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm font-semibold text-amber-900 select-none transition-colors hover:bg-amber-100 active:bg-amber-200 ${FOCUS}`}>
                        <span aria-hidden="true">📤</span>
                        <span>{intl.formatMessage({id: 'travel_pins.offline.pending_count'}, {count})}</span>
                        <span aria-hidden="true">›</span>
                    </button>
                    <SendNowButton/>
                </div>
                <PendingQueueStatus/>
            </div>
        </section>
    );
};

export default PendingQueueBar;
