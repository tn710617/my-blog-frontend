import {useCallback} from 'react';
import useIsDesktop from '../../../hooks/useIsDesktop';
import {useMapStore} from '../stores/mapStore';
import {useModalStore} from '../stores/modalStore';
import {useListStore} from '../stores/listStore';
import {ZOOM_LEVELS} from '../utils';

// 清單是進入地圖的另一個入口(決策 24vsz-1 第 21 點):點清單的一則,手機寬先切回地圖,
// 地圖飛到那個點、打開它的內容(與點地圖上的足跡同一個面板)。
export const useFocusPin = () => {
    const isDesktop = useIsDesktop();

    return useCallback((pin) => {
        if (!isDesktop) useListStore.getState().setView('map');
        const map = useMapStore.getState().mapInstance;
        try {
            // 手機寬的地圖剛從隱藏切回來,先讓它量一次自己的大小再飛
            map?.resize?.();
            map?.flyTo?.({center: pin.coordinates, zoom: Math.max(ZOOM_LEVELS.CITY, map.getZoom?.() || 0), duration: 1200});
        } catch {}
        useModalStore.getState().openModal('display', {pin, pinId: pin.id});
    }, [isDesktop]);
};
