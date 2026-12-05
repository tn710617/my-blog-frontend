import {useCallback} from 'react';
import {useMapStore} from '../stores/mapStore';
import {flyToLocation, ZOOM_LEVELS} from '../utils/cameraHelpers';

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
