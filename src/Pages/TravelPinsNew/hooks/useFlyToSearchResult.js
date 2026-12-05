import {useCallback} from 'react';
import {useMapStore} from '../stores/mapStore';
import {flyToLocation, ZOOM_LEVELS} from '../utils/cameraHelpers';

// 地圖頁搜尋框選了一個結果之後,把地圖飛過去:座標搜尋拉到街道,國家看全國,區域 / 城市看城市
export function useFlyToSearchResult() {
    const mapInstance = useMapStore((s) => s.mapInstance);

    return useCallback((location) => {
        if (!mapInstance || !location?.center) return;
        const [longitude, latitude] = location.center;

        let zoom;
        if (location.place_type?.includes('coordinate')) {
            zoom = ZOOM_LEVELS.STREET;
        } else if (location.place_type?.includes('country')) {
            zoom = ZOOM_LEVELS.COUNTRY;
        } else if (location.place_type?.includes('region') || location.place_type?.includes('place')) {
            zoom = ZOOM_LEVELS.CITY;
        } else {
            zoom = ZOOM_LEVELS.COUNTRY;
        }

        flyToLocation(mapInstance, {longitude, latitude, zoom, duration: 2000});
    }, [mapInstance]);
}
