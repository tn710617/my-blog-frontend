import React, { useState } from 'react';
import { useIntl } from 'react-intl';
import { useModalStore } from '../../stores/modalStore';
import { useDeleteTravelPin } from '../../hooks/useTravelPinsApi';
import { createModalClasses } from '../../utils/modalStyles';
import { isOnlineNow } from '../../../../hooks/useOnlineStatus';

const DeleteConfirmationModal = () => {
  const intl = useIntl();
  const activeModal = useModalStore((s) => s.activeModal);
  const modalData = useModalStore((s) => s.modalData);
  const closeModal = useModalStore((s) => s.closeModal);
  const openModal = useModalStore((s) => s.openModal);

  const deletePinMutation = useDeleteTravelPin();
  const [needsNetwork, setNeedsNetwork] = useState(false);

  if (activeModal !== 'delete' || !(modalData?.pin || modalData?.pinId)) return null;

  const pin = modalData.pin;
  const pinId = modalData.pinId || pin?.id;

  const onCancel = () => openModal('display', { pin, pinId });

  // 刪除既有的點不排隊:沒有網路就講明、面板留著(決策 24vsz-1 第 25 點)
  const onConfirm = async () => {
    setNeedsNetwork(false);
    if (!isOnlineNow()) {
      setNeedsNetwork(true);
      return;
    }
    try {
      await deletePinMutation.mutateAsync(pinId);
      closeModal();
    } catch (e) {
      console.error('Failed to delete pin', e);
      if (!e?.response) setNeedsNetwork(true);
      else closeModal();
    }
  };

  const t = (id) => intl.formatMessage({ id });
  const formatDate = (date) => intl.formatDate(new Date(date));

  return (
    <div className={createModalClasses.body()}>
      <p className="text-sm font-medium text-red-600">{t('travel_pins.delete_modal.subtitle')}</p>
      <div className="space-y-4">
        <div className={createModalClasses.contentSection('danger')}>
          <div className={createModalClasses.sectionContent()}>
            <div className={createModalClasses.sectionIcon('danger')}>📍</div>
            <div className={createModalClasses.sectionText()}>
              <div className={createModalClasses.sectionLabel()}>{t('travel_pins.delete_modal.pin_to_delete')}</div>
              <div className={createModalClasses.sectionTitle()}>{pin?.title}</div>
              {pin?.visited_at && (
                <div className="text-xs text-slate-500 mt-2">{t('travel_pins.popup.visited')} {formatDate(pin.visited_at)}</div>
              )}
            </div>
          </div>
        </div>

        <div className={createModalClasses.contentSection('warning')}>
          <div className={createModalClasses.sectionContent()}>
            <div className={createModalClasses.sectionIcon('small') + " bg-gradient-to-br from-amber-400 to-orange-500"}>💡</div>
            <div className="text-sm text-slate-700">
              <div className="font-semibold mb-1">{t('travel_pins.delete_modal.confirmation_title')}</div>
              <div>{t('travel_pins.delete_modal.confirmation_text')}</div>
            </div>
          </div>
        </div>
      </div>

      {needsNetwork && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
          <span aria-hidden="true">📶</span>
          <span>{t('travel_pins.offline.needs_network_delete')}</span>
        </p>
      )}

      <div className={createModalClasses.actions()}>
        <button type="button" onClick={onCancel} className={createModalClasses.button('secondary')}>
          {t('travel_pins.delete_modal.cancel_button')}
        </button>
        <button type="button" onClick={onConfirm} disabled={deletePinMutation.isPending} className={createModalClasses.button('danger')}>
          {t('travel_pins.delete_modal.delete_forever_button')}
        </button>
      </div>
    </div>
  );
};

export default DeleteConfirmationModal;
