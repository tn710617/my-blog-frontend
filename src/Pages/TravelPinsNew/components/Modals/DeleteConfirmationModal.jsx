import React from 'react';
import { useIntl } from 'react-intl';
import { useModalStore } from '../../stores/modalStore';
import { useDeleteTravelPin } from '../../hooks/useTravelPinsApi';
import { createModalClasses } from '../../utils/modalStyles';

// 刪除確認,放在地圖點面板(PinSheet)裡;標題與關閉鈕由面板提供
const DeleteConfirmationModal = () => {
  const intl = useIntl();
  const activeModal = useModalStore((s) => s.activeModal);
  const modalData = useModalStore((s) => s.modalData);
  const closeModal = useModalStore((s) => s.closeModal);
  const openModal = useModalStore((s) => s.openModal);

  const deletePinMutation = useDeleteTravelPin();

  if (activeModal !== 'delete' || !(modalData?.pin || modalData?.pinId)) return null;

  const pin = modalData.pin;
  const pinId = modalData.pinId || pin?.id;

  // 取消:在同一個面板裡退回地圖點資訊(返回鍵、Esc、關閉鈕則是整個關掉,見 modalStore 的 stepBack)
  const onCancel = () => openModal('display', { pin, pinId });

  const onConfirm = async () => {
    try {
      await deletePinMutation.mutateAsync(pinId);
    } catch (e) {
      console.error('Failed to delete pin', e);
    } finally {
      closeModal();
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
