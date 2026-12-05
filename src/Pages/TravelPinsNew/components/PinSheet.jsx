import React, {useRef} from 'react';
import {useIntl} from 'react-intl';
import BottomSheet from '../../../Components/BottomSheet';
import {MODAL_TYPES, useModalStore} from '../stores/modalStore';
import {usePinFromCache} from '../hooks/useTravelPinsApi';
import DisplayPopup from './Popups/DisplayPopup';
import EditPinModal from './Modals/EditPinModal';
import EscConfirmModal from './Modals/EscConfirmModal';
import DeleteConfirmationModal from './Modals/DeleteConfirmationModal';

const SHEET_TYPES = [MODAL_TYPES.DISPLAY, MODAL_TYPES.FORM, MODAL_TYPES.DELETE];

// 地圖點的彈出視窗共用一個底部面板,返回鍵只動面板、不離開地圖頁(決策 23vsz-1 第 3 點)。
const PinSheet = () => {
    const intl = useIntl();
    const activeModal = useModalStore((s) => s.activeModal);
    const modalData = useModalStore((s) => s.modalData);
    const stepBack = useModalStore((s) => s.stepBack);
    const cachedPin = usePinFromCache(modalData?.pinId ?? modalData?.pin?.id);

    const isOpen = SHEET_TYPES.includes(activeModal);
    const phase = !isOpen ? null
        : activeModal === MODAL_TYPES.FORM && modalData?.confirmOpen ? 'confirm' : activeModal;

    const t = (id) => intl.formatMessage({id});
    const pinTitle = (cachedPin || modalData?.pin)?.title || '';
    const titleOf = {
        [MODAL_TYPES.DISPLAY]: pinTitle,
        [MODAL_TYPES.FORM]: t(modalData?.pin ? 'travel_pins.form.edit_title' : 'travel_pins.form.add_title'),
        [MODAL_TYPES.DELETE]: t('travel_pins.delete_modal.title'),
        confirm: t('travel_pins.unsaved_modal.title'),
    };

    const lastTitleRef = useRef('');
    if (phase) lastTitleRef.current = titleOf[phase];

    return (
        <BottomSheet open={isOpen} onClose={stepBack} title={lastTitleRef.current} testId="pin-sheet">
            {phase === MODAL_TYPES.DISPLAY && <DisplayPopup/>}
            {phase === MODAL_TYPES.FORM && <EditPinModal/>}
            {phase === 'confirm' && <EscConfirmModal/>}
            {phase === MODAL_TYPES.DELETE && <DeleteConfirmationModal/>}
        </BottomSheet>
    );
};

export default PinSheet;
