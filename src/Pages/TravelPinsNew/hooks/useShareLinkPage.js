import {useEffect, useRef, useState} from 'react';
import {getShareTokenFromUrl, useSharedContent} from '../../../APIs/travel-pins';
import {useMapStore} from '../stores/mapStore';
import {useListStore} from '../stores/listStore';
import {useModalStore} from '../stores/modalStore';
import {ZOOM_LEVELS} from '../utils';

// 帶非公開連結打開地圖頁時(決策 24vsz-1 第 19、22 點):
// - 地圖點的連結:打開那個點的內容,地圖準備好就飛過去;
// - 旅程的連結:「顯示一趟旅程」(畫線、縮放到整趟、清單捲到那一段);
// - 頁面帶不收錄的標記,並把往外送的來源網址收成只有網域,識別碼不跟著出去。
export const useShareLinkPage = () => {
    const [token] = useState(() => getShareTokenFromUrl());
    const {data: shared} = useSharedContent();
    const mapInstance = useMapStore((s) => s.mapInstance);
    const openedRef = useRef(false);
    const flownRef = useRef(false);

    useEffect(() => {
        if (!shared || openedRef.current) return;
        openedRef.current = true;
        if (shared.type === 'pin') {
            const pin = shared.pins[0];
            useListStore.getState().setView('map');
            useModalStore.getState().openModal('display', {pin, pinId: pin.id});
        } else {
            useListStore.getState().setView('map');
            useListStore.getState().showTrip(shared.trip.id);
        }
    }, [shared]);

    // 路線與縮放由 TripRoute 跟著地圖畫;點的連結要等地圖有了才飛得過去
    useEffect(() => {
        if (shared?.type !== 'pin' || !mapInstance || flownRef.current) return;
        flownRef.current = true;
        const pin = shared.pins[0];
        try {
            mapInstance.flyTo?.({center: pin.coordinates, zoom: Math.max(ZOOM_LEVELS.CITY, mapInstance.getZoom?.() || 0), duration: 1200});
        } catch {}
    }, [shared, mapInstance]);

    useEffect(() => {
        if (!token) return undefined;
        const metas = [
            ['robots', 'noindex, nofollow'],
            // strict-origin:往外的請求與連結只帶網域、不帶路徑與參數。不用 no-referrer:限定網域的地圖金鑰靠來源網域認
            ['referrer', 'strict-origin'],
        ].map(([name, content]) => {
            const meta = document.createElement('meta');
            meta.name = name;
            meta.content = content;
            meta.dataset.shareLink = '';
            document.head.appendChild(meta);
            return meta;
        });
        return () => metas.forEach((meta) => meta.remove());
    }, [token]);
};
