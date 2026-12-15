import React, {useEffect, useRef} from 'react';
import {useIntl} from 'react-intl';
import BottomSheet from '../../../Components/BottomSheet';
import {MODAL_TYPES, useModalStore} from '../stores/modalStore';
import {usePinFromCache} from '../hooks/useTravelPinsApi';
import DisplayPopup from './Popups/DisplayPopup';
import EditPinModal from './Modals/EditPinModal';
import EscConfirmModal from './Modals/EscConfirmModal';
import DeleteConfirmationModal from './Modals/DeleteConfirmationModal';
import PhotoViewer from './PhotoViewer';
import TripDeleteConfirm from './Modals/TripDeleteConfirm';
import {stopVoicePlayback} from '../stores/voicePlayerStore';
import PendingQueueList from './Offline/PendingQueueList';

const SHEET_TYPES = [MODAL_TYPES.DISPLAY, MODAL_TYPES.FORM, MODAL_TYPES.DELETE, MODAL_TYPES.PHOTO, MODAL_TYPES.PENDING];

// 地圖點的彈出視窗共用一個底部面板,返回鍵只動面板、不離開地圖頁(決策 23vsz-1 第 3 點);
// 刪除旅程的確認(表單裡按的)也換在同一個面板裡,取消或返回鍵退回表單,表單內容由 modalData.draft 接回來;
// 照片放大畫面是同一個面板的全螢幕樣子,所以從地圖點資訊點開照片、再返回,歷史紀錄裡始終只有面板那一筆。
const PinSheet = () => {
    const intl = useIntl();
    const activeModal = useModalStore((s) => s.activeModal);
    const modalData = useModalStore((s) => s.modalData);
    const stepBack = useModalStore((s) => s.stepBack);
    const cachedPin = usePinFromCache(modalData?.pinId ?? modalData?.pin?.id);

    const isOpen = SHEET_TYPES.includes(activeModal);
    const phase = !isOpen ? null
        : activeModal === MODAL_TYPES.FORM && modalData?.tripDelete ? 'trip-delete'
            : activeModal === MODAL_TYPES.FORM && modalData?.confirmOpen ? 'confirm' : activeModal;

    const t = (id) => intl.formatMessage({id});
    const pinTitle = (cachedPin || modalData?.pin)?.title || '';
    const titleOf = {
        [MODAL_TYPES.DISPLAY]: pinTitle,
        [MODAL_TYPES.FORM]: t(modalData?.pin ? 'travel_pins.form.edit_title'
            : modalData?.queued ? 'travel_pins.offline.edit_queued_title' : 'travel_pins.form.add_title'),
        [MODAL_TYPES.PENDING]: t(modalData?.pendingDelete ? 'travel_pins.offline.delete_title' : 'travel_pins.offline.queue_title'),
        [MODAL_TYPES.DELETE]: t('travel_pins.delete_modal.title'),
        [MODAL_TYPES.PHOTO]: modalData?.title || pinTitle,
        confirm: t('travel_pins.unsaved_modal.title'),
        'trip-delete': t('travel_pins.trip.delete_title'),
    };

    // 錄音播放的範圍:看同一個點(地圖點內容與照片放大畫面之間切換)時一直播;面板關掉、換到另一個點、
    // 或換成表單 / 確認畫面時停(決策 24vsz-1 第 11 點)。表單裡的試聽屬於表單那個範圍,離開表單就停。
    const pinKey = modalData?.pinId ?? modalData?.pin?.id ?? null;
    const playbackScope = !phase ? null
        : phase === MODAL_TYPES.DISPLAY || phase === MODAL_TYPES.PHOTO ? `view:${pinKey}` : `${phase}:${pinKey}`;
    useEffect(() => () => stopVoicePlayback(), [playbackScope]);

    const lastTitleRef = useRef('');
    if (phase) lastTitleRef.current = titleOf[phase];

    return (
        <BottomSheet open={isOpen} onClose={stepBack} title={lastTitleRef.current} testId="pin-sheet"
                     fullScreen={phase === MODAL_TYPES.PHOTO}>
            {phase === MODAL_TYPES.DISPLAY && <DisplayPopup/>}
            {phase === MODAL_TYPES.FORM && <EditPinModal/>}
            {phase === 'confirm' && <EscConfirmModal/>}
            {phase === 'trip-delete' && <TripDeleteConfirm/>}
            {phase === MODAL_TYPES.DELETE && <DeleteConfirmationModal/>}
            {phase === MODAL_TYPES.PHOTO && <PhotoViewer/>}
            {phase === MODAL_TYPES.PENDING && <PendingQueueList/>}
        </BottomSheet>
    );
};

export default PinSheet;
