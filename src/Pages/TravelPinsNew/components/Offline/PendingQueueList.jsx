import React from 'react';
import {useIntl} from 'react-intl';
import {useModalStore} from '../../stores/modalStore';
import {isQueuedSending, useOfflineQueueStore} from '../../offline/offlineQueueStore';
import {deleteQueued} from '../../../../offline/travelPinsDb';
import SendNowButton from './SendNowButton';
import PendingQueueStatus from './PendingQueueStatus';
import {DANGER, SECONDARY} from './offlineClass';

const PendingEntry = ({entry, sending, onEdit, onDelete}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const photoCount = entry.photos.length;
    const voiceCount = entry.voiceNotes.length;

    return (
        <li data-testid="pending-entry" className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{entry.fields.title}</p>
                <p className="text-xs text-slate-500">
                    {t('travel_pins.offline.queued_at', {at: intl.formatDate(new Date(entry.queuedAt), {dateStyle: 'medium', timeStyle: 'short'})})}
                    {photoCount > 0 && ` · 📷 ${photoCount}`}
                    {voiceCount > 0 && ` · 🎙️ ${voiceCount}`}
                </p>
                {entry.fields.note && <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-slate-700">{entry.fields.note}</p>}
                {sending && <p className="mt-1 text-sm font-semibold text-indigo-700">{t('travel_pins.offline.entry_sending')}</p>}
                {entry.error && !sending && (
                    <p className="mt-1 text-sm text-red-700">
                        {entry.error === 'server' ? t('travel_pins.offline.entry_server_error') : t('travel_pins.offline.entry_invalid', {message: entry.error})}
                    </p>
                )}
            </div>
            <div className="flex gap-2">
                <button type="button" onClick={() => onEdit(entry)} disabled={sending} className={`${SECONDARY} flex-1`}>
                    {t('travel_pins.offline.edit_entry')}
                </button>
                <button type="button" onClick={() => onDelete(entry)} disabled={sending} className={`${SECONDARY} text-red-700`}>
                    {t('travel_pins.offline.delete_entry')}
                </button>
            </div>
        </li>
    );
};

// 待送出清單:每一筆可打開看與修改(同一張表單)、刪除前問一次,都在同一個底部面板裡(決策 24vsz-1 第 25 點、決策 23vsz-1 第 3 點)
const PendingQueueList = () => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const entries = useOfflineQueueStore((s) => s.entries);
    // 正在送出的那一筆不能改、不能刪:請求已經出去,改的會被送完清掉、刪的仍會建出點(決策 24vsz-1 第 25 點)
    const sendingId = useOfflineQueueStore((s) => s.sendingId);
    const refresh = useOfflineQueueStore((s) => s.refresh);
    const modalData = useModalStore((s) => s.modalData);
    const openModal = useModalStore((s) => s.openModal);
    const updateModalData = useModalStore((s) => s.updateModalData);
    const stepBack = useModalStore((s) => s.stepBack);
    const pendingDelete = modalData?.pendingDelete;

    if (pendingDelete) {
        const confirm = async () => {
            if (isQueuedSending(pendingDelete.id)) return;
            await deleteQueued(pendingDelete.id);
            await refresh();
            updateModalData({pendingDelete: null});
        };
        return (
            <div className="space-y-4 pt-2">
                <p className="text-sm text-slate-700">{t('travel_pins.offline.delete_confirm_text', {title: pendingDelete.fields.title})}</p>
                <div className="flex gap-3">
                    <button type="button" onClick={stepBack} className={`${SECONDARY} flex-1`}>{t('travel_pins.offline.delete_cancel')}</button>
                    <button type="button" onClick={confirm} className={`${DANGER} flex-1`}>{t('travel_pins.offline.delete_confirm')}</button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4 pt-2" data-testid="pending-queue-list">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-700">{t('travel_pins.offline.pending_count', {count: entries.length})}</p>
                {entries.length > 0 && <SendNowButton/>}
            </div>
            <PendingQueueStatus/>
            {entries.length === 0
                ? <p className="text-sm text-slate-600">{t('travel_pins.offline.queue_empty')}</p>
                : (
                    <ul className="space-y-3">
                        {entries.map((entry) => (
                            <PendingEntry key={entry.id} entry={entry} sending={entry.id === sendingId}
                                          onEdit={(target) => !isQueuedSending(target.id) && openModal('form', {queued: target})}
                                          onDelete={(target) => !isQueuedSending(target.id) && updateModalData({pendingDelete: target})}/>
                        ))}
                    </ul>
                )}
        </div>
    );
};

export default PendingQueueList;
