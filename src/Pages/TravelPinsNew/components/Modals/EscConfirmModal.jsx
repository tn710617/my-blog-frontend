import React from 'react';
import {useIntl} from 'react-intl';
import {useModalStore, MODAL_TYPES} from '../../stores/modalStore';
import {createModalClasses} from '../../utils/modalStyles';

// 離開前確認(編輯表單改過內容又要關),放在地圖點面板(PinSheet)裡、取代表單;標題與關閉鈕由面板提供。
// 改過的內容存在 modalStore 的 draft,回到表單時照它填回去。
const EscConfirmModal = () => {
    const intl = useIntl();
    const activeModal = useModalStore((s) => s.activeModal);
    const modalData = useModalStore((s) => s.modalData);
    const updateModalData = useModalStore((s) => s.updateModalData);
    const closeModal = useModalStore((s) => s.closeModal);

    if (!(activeModal === MODAL_TYPES.FORM && modalData?.confirmOpen)) return null;

    const t = (id) => intl.formatMessage({id});

    return (
        <div className={createModalClasses.body()}>
            <p className="text-sm font-medium text-amber-700">{t('travel_pins.unsaved_modal.subtitle')}</p>
            <div className={createModalClasses.contentSection('info')}>
                <div className={createModalClasses.sectionContent()}>
                    <div className={createModalClasses.sectionIcon('small')}>💡</div>
                    <div className="text-sm text-slate-700">
                        <div className="font-semibold mb-1">{t('travel_pins.unsaved_modal.question')}</div>
                        <div>{t('travel_pins.unsaved_modal.answer')}</div>
                    </div>
                </div>
            </div>

            <div className={createModalClasses.actions()}>
                <button type="button" onClick={() => updateModalData({confirmOpen: false})}
                        className={createModalClasses.button('continue')}>
                    {t('travel_pins.unsaved_modal.continue_button')}
                </button>
                <button type="button" onClick={closeModal} className={createModalClasses.button('secondary')}>
                    {t('travel_pins.unsaved_modal.discard_button')}
                </button>
            </div>
        </div>
    );
};

export default EscConfirmModal;
