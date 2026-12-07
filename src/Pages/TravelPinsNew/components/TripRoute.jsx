import {useEffect, useMemo} from 'react';
import {useMapStore} from '../stores/mapStore';
import {useListStore} from '../stores/listStore';
import {useTravelPins} from '../hooks/useTravelPinsApi';
import {sortPins} from '../utils/pinOrder';
import {boundsOf, clearTripRoute, drawTripRoute} from '../utils/tripRoute';
import {ZOOM_LEVELS} from '../utils';

const FIT_PADDING = {top: 96, bottom: 64, left: 48, right: 48};

// 「顯示一趟旅程」在地圖上的那一半(接口見 stores/listStore.js 的 showTrip):選了某一趟就把那一趟讀者看得到的點
// 照清單的順序用直線連起來、縮放到看得到整趟;沒選就拿掉線。點的清單本來就只含讀者看得到的(訪客只拿到公開的點,
// 決策 24vsz-1 第 18 點),所以訪客的線只連公開的點。
const TripRoute = () => {
    const mapInstance = useMapStore((s) => s.mapInstance);
    const shownTripId = useListStore((s) => s.shownTripId);
    const {data: pins = []} = useTravelPins();

    const coordinates = useMemo(() => (shownTripId == null ? [] : sortPins(pins.filter((pin) => pin.travel_trip?.id === shownTripId))
        .map((pin) => pin.coordinates)), [pins, shownTripId]);
    const key = JSON.stringify(coordinates);

    useEffect(() => {
        if (!mapInstance) return;
        try {
            if (coordinates.length < 2) clearTripRoute(mapInstance);
            if (coordinates.length === 0) return;
            if (coordinates.length >= 2) drawTripRoute(mapInstance, coordinates);
            mapInstance.resize?.();
            mapInstance.fitBounds(boundsOf(coordinates), {padding: FIT_PADDING, maxZoom: ZOOM_LEVELS.STREET, duration: 1200});
        } catch {}
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mapInstance, key]);

    useEffect(() => () => {
        try { if (mapInstance) clearTripRoute(mapInstance); } catch {}
    }, [mapInstance]);

    return null;
};

export default TripRoute;
