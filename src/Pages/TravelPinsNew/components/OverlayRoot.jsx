import React, {useEffect} from 'react';
import {MODAL_TYPES, useModalStore} from '../stores/modalStore';
import {useMapStore} from '../stores/mapStore';
import {Z_INDEX} from '../utils/zIndex';
import PhotoModal from './Modals/PhotoModal';
import {disableAll, enableAll} from '../utils/mapInteractionController'

const OverlayRoot = () => {
    const activeModal = useModalStore((s) => s.activeModal);
    const closePhotoAndBackToDisplay = useModalStore((s) => s.closePhotoAndBackToDisplay);
    const mapInstance = useMapStore((s) => s.mapInstance);
    const isOpen = activeModal === MODAL_TYPES.PHOTO;

    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        try {
            disableAll(mapInstance);
        } catch {
        }
        return () => {
            document.body.style.overflow = prevOverflow;
            try {
                enableAll(mapInstance);
            } catch {
            }
        };
    }, [isOpen, mapInstance]);

    if (!isOpen) return null;

    return (
        <div style={{position: 'fixed', inset: 0, zIndex: Z_INDEX.OVERLAY}}>
            <div
                role="presentation"
                onClick={closePhotoAndBackToDisplay}
                style={{position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)'}}
            />
            <div
                className="fixed inset-0 flex justify-center p-4 overflow-y-auto"
                onClick={closePhotoAndBackToDisplay}
            >
                <div
                    className="my-4 self-center w-full"
                    style={{zIndex: Z_INDEX.MODAL, pointerEvents: 'auto'}}
                    onClick={(e) => e.stopPropagation()}
                >
                    <PhotoModal withinOverlay/>
                </div>
            </div>
        </div>
    );
};

export default OverlayRoot;
