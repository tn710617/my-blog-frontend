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

// 旅遊地圖頁的彈出視窗:地圖點資訊、新增 / 編輯、刪除確認、離開前確認,共用一個底部面板
// (決策 23vsz-1 第 3 點,票 32vsz;面板與返回鍵行為是票 31vsz 的 BottomSheet)。
// 在這幾種之間切換時面板不關不開,瀏覽器歷史只多一筆;關閉鈕、Esc、點外面、往下滑、返回鍵都走 modalStore 的 stepBack,
// 改過的表單先問要不要放棄、編輯退回地圖點資訊,其餘直接關。照片放大畫面不在這裡(OverlayRoot,票 33vsz 重做)。
// 守它的是 __tests__/TravelPinsPageMobile.test.js。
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

    // 關閉動畫那 200ms 內容已經不在了,標題留著上一個,不要閃成空白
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
