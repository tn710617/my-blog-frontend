import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import ConfirmSheet from '../../../../Components/ConfirmSheet';
import {useBatchDeleteTravelPins, useBatchUpdateTravelPins} from '../../../../APIs/travel-pins';
import {useListStore} from '../../stores/listStore';
import {useModalStore} from '../../stores/modalStore';
import BatchTripSheet from './BatchTripSheet';
import {DANGER, PRIMARY, QUIET} from './listClass';

// 選取模式的批次動作(決策 24vsz-1 第 16、21 點):勾了至少一則才能按 —— 一次歸進某一趟(或設成不屬於任何一趟)、
// 一次切成公開或只有自己看、一次刪除。刪除前用全站共用的底部面板問一次、寫明幾個。後端照舊一個點一個請求。
const SelectionBar = () => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const selectedIds = useListStore((s) => s.selectedIds);
    const clearSelected = useListStore((s) => s.clearSelected);
    const batchUpdate = useBatchUpdateTravelPins();
    const batchDelete = useBatchDeleteTravelPins();
    const [sheet, setSheet] = useState(null); // 'trip' | 'delete'

    const count = selectedIds.length;
    const busy = batchUpdate.isPending || batchDelete.isPending;
    const disabled = count === 0 || busy;

    const update = (changes, onDone) => batchUpdate.mutate({ids: selectedIds, changes}, {onSuccess: onDone});

    const confirmDelete = () => batchDelete.mutate(selectedIds, {
        onSuccess: ({deleted}) => {
            // 刪掉的點若正開著內容面板,一起關掉
            const {activeModal, modalData, closeModal} = useModalStore.getState();
            if (activeModal && deleted.some((id) => String(id) === String(modalData?.pinId ?? modalData?.pin?.id))) closeModal();
            clearSelected();
            setSheet(null);
        },
    });

    return (
        <div data-testid="selection-bar"
             className="shrink-0 border-t border-slate-200 bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_12px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700" aria-live="polite">{t('travel_pins.list.selected_count', {count})}</p>
                {count > 0 && (
                    <button type="button" onClick={clearSelected} className={QUIET}>{t('travel_pins.list.clear_selection')}</button>
                )}
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                <button type="button" disabled={disabled} onClick={() => setSheet('trip')} className={PRIMARY}>
                    {t('travel_pins.list.action_assign_trip')}
                </button>
                <button type="button" disabled={disabled} onClick={() => update({visibility: 'public'})} className={`${QUIET} border border-slate-200`}>
                    {t('travel_pins.list.action_make_public')}
                </button>
                <button type="button" disabled={disabled} onClick={() => update({visibility: 'private'})} className={`${QUIET} border border-slate-200`}>
                    {t('travel_pins.list.action_make_private')}
                </button>
                <button type="button" disabled={disabled} onClick={() => setSheet('delete')} className={`${DANGER} border border-red-200`}>
                    {t('travel_pins.list.action_delete')}
                </button>
            </div>

            <BatchTripSheet
                open={sheet === 'trip'}
                count={count}
                onClose={() => setSheet(null)}
                onPick={(tripId) => update({travel_trip_id: tripId}, () => setSheet(null))}
                busy={batchUpdate.isPending}
            />
            <ConfirmSheet
                open={sheet === 'delete'}
                onClose={() => setSheet(null)}
                title={t('travel_pins.list.delete_title', {count})}
                body={t('travel_pins.list.delete_body', {count})}
                confirmText={t('travel_pins.list.delete_confirm', {count})}
                onConfirm={confirmDelete}
                isLoading={batchDelete.isPending}
            />
        </div>
    );
};

export default SelectionBar;
