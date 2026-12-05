import React, {useEffect} from 'react';
import {MODAL_TYPES, useModalStore} from '../stores/modalStore';
import {useMapStore} from '../stores/mapStore';
import {Z_INDEX} from '../utils/zIndex';
import PhotoModal from './Modals/PhotoModal';
import {disableAll, enableAll} from '../utils/mapInteractionController'

// 照片放大畫面的外框(黑底、點外面回到地圖點資訊)。
// 地圖點資訊、新增 / 編輯、刪除確認、離開前確認改在共用底部面板 PinSheet 裡(票 32vsz);
// 照片放大畫面由票 33vsz 重做,在那之前留在這裡。
const OverlayRoot = () => {
    const activeModal = useModalStore((s) => s.activeModal);
    const closePhotoAndBackToDisplay = useModalStore((s) => s.closePhotoAndBackToDisplay);
    const mapInstance = useMapStore((s) => s.mapInstance);
    const isOpen = activeModal === MODAL_TYPES.PHOTO;

    // 開著時鎖住頁面捲動、停掉地圖操作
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
