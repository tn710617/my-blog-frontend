import React from 'react';
import {useIntl} from 'react-intl';
import {MODAL_TYPES, useModalStore} from '../../stores/modalStore';
import {useDeleteTravelTrip} from '../../../../APIs/travel-trips';
import {createModalClasses} from '../../utils/modalStyles';

/**
 * 刪除旅程前問一次(決策 24vsz-1 第 16 點):換在地圖點表單同一個底部面板裡,講清楚裡面的點會留著、
 * 只是不再屬於任何一趟。取消(或返回鍵,見 modalStore 的 stepBack)退回表單;確認後才送出刪除,
 * 表單上選著的若正是這一趟,改成不屬於任何一趟。
 */
const TripDeleteConfirm = () => {
    const intl = useIntl();
    const activeModal = useModalStore((s) => s.activeModal);
    const modalData = useModalStore((s) => s.modalData);
    const updateModalData = useModalStore((s) => s.updateModalData);
    const deleteMutation = useDeleteTravelTrip();

    const trip = modalData?.tripDelete;
    if (activeModal !== MODAL_TYPES.FORM || !trip) return null;

    const t = (id, values) => intl.formatMessage({id}, values);

    const onCancel = () => updateModalData({tripDelete: null});

    const onConfirm = async () => {
        try {
            await deleteMutation.mutateAsync(trip.id);
        } catch {
            return; // 失敗的提示由 useDeleteTravelTrip 顯示,確認畫面留著可重試
        }
        const draft = useModalStore.getState().modalData?.draft || {};
        const draftTrip = draft.trip?.id === trip.id ? {id: null} : draft.trip;
        updateModalData({tripDelete: null, draft: {...draft, trip: draftTrip}});
    };

    return (
        <div className={createModalClasses.body()} data-testid="trip-delete-confirm">
            <div className={createModalClasses.contentSection('danger')}>
                <div className={createModalClasses.sectionContent()}>
                    <div className={createModalClasses.sectionIcon('danger')} aria-hidden="true">🧳</div>
                    <div className={createModalClasses.sectionText()}>
                        <div className={createModalClasses.sectionLabel()}>{t('travel_pins.trip.delete_subtitle')}</div>
                        <div className={createModalClasses.sectionTitle()}>{trip.name}</div>
                    </div>
                </div>
            </div>

            <div className={createModalClasses.contentSection('warning')}>
                <div className={createModalClasses.sectionContent()}>
                    <div className={createModalClasses.sectionIcon('small') + ' bg-gradient-to-br from-amber-400 to-orange-500'} aria-hidden="true">💡</div>
                    <div className="text-sm text-slate-700">{t('travel_pins.trip.delete_pins_stay')}</div>
                </div>
            </div>

            <div className={createModalClasses.actions()}>
                <button type="button" onClick={onCancel} className={createModalClasses.button('secondary')}>
                    {t('travel_pins.trip.delete_cancel')}
                </button>
                <button type="button" onClick={onConfirm} disabled={deleteMutation.isPending}
                        className={`${createModalClasses.button('danger')} disabled:opacity-60`}>
                    {t('travel_pins.trip.delete_confirm')}
                </button>
            </div>
        </div>
    );
};

export default TripDeleteConfirm;
