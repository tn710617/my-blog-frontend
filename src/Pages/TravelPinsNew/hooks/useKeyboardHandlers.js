import {useEffect} from 'react';
import {useModalStore, MODAL_TYPES} from '../stores/modalStore';

// 照片放大畫面的 Esc:關掉照片、回到地圖點資訊。
// 地圖點資訊、新增 / 編輯、刪除確認、離開前確認在共用底部面板(PinSheet)裡,它們的 Esc 由面板自己處理
// (BottomSheet 的 onClose → modalStore 的 stepBack),這裡不攔,否則面板收不到 Esc(票 32vsz)。
export const useKeyboardHandlers = () => {
    useEffect(() => {
        const onKeyDownCapture = (e) => {
            if (e.key !== 'Escape') return;
            const {activeModal, closePhotoAndBackToDisplay} = useModalStore.getState();
            if (activeModal !== MODAL_TYPES.PHOTO) return;

            e.preventDefault();
            e.stopPropagation();
            closePhotoAndBackToDisplay();
        };

        document.addEventListener('keydown', onKeyDownCapture, true);
        return () => document.removeEventListener('keydown', onKeyDownCapture, true);
    }, []);
};
