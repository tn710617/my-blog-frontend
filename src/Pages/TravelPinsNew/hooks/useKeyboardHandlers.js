import {useEffect} from 'react';
import {useModalStore, MODAL_TYPES} from '../stores/modalStore';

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
