import {useCallback} from 'react';
import useIsDesktop from '../../../hooks/useIsDesktop';
import {useMapStore} from '../stores/mapStore';
import {useModalStore} from '../stores/modalStore';
import {useListStore} from '../stores/listStore';
import {ZOOM_LEVELS} from '../utils';
import {revealZoom} from '../utils/pinClusters';
import {useTravelPins} from './useTravelPinsApi';

// 清單與搜尋結果是進入地圖的另外兩個入口(決策 24vsz-1 第 21、23 點):點一則,手機寬先切回地圖,
// 地圖飛到那個點、打開它的內容(與點地圖上的足跡同一個面板)。那個點在要飛去的縮放層級若還收在一顆圓裡,
// 就再放大到它分得開的那一層(第 24 點)。
export const useFocusPin = () => {
    const isDesktop = useIsDesktop();
    const {data: pins = []} = useTravelPins();

    return useCallback((pin) => {
        if (!isDesktop) useListStore.getState().setView('map');
        const map = useMapStore.getState().mapInstance;
        try {
            // 手機寬的地圖剛從隱藏切回來,先讓它量一次自己的大小再飛
            map?.resize?.();
            const zoom = revealZoom(pins, pin.id, Math.max(ZOOM_LEVELS.CITY, map.getZoom?.() || 0));
            map?.flyTo?.({center: pin.coordinates, zoom, duration: 1200});
        } catch {}
        useModalStore.getState().openModal('display', {pin, pinId: pin.id});
    }, [isDesktop, pins]);
};
