import React from 'react';
import {useMapStore} from './stores/mapStore';
import {useModalStore} from './stores/modalStore';
import MapContainer from './components/MapContainer';
import MapLoadingIndicator from './components/MapLoadingIndicator';
import MobileGestureToggle from './components/MobileGestureToggle';
import SymbolsManager from './components/SymbolsManager';
import PinSheet from './components/PinSheet';
import TravelPinsSearchBar from './components/TravelPinsSearchBar';
import LocationButton from './components/LocationButton';
import PlacePinButton from './components/PlacePinButton';
import PinNotFoundNotice from './components/PinNotFoundNotice';
import ShareLinkNotice from './components/Share/ShareLinkNotice';
import TripShareLinkSection from './components/Share/TripShareLinkSection';
import {useShareLinkPage} from './hooks/useShareLinkPage';
import PinList from './components/List/PinList';
import ViewToggle from './components/ViewToggle';
import TripRoute from './components/TripRoute';
import SelectedTripCard from './components/SelectedTripCard';
import {useListStore} from './stores/listStore';
import {registerTripPanelSection} from './stores/tripPanelStore';
import TripLinksSection from './components/Links/TripLinksSection';
import MapboxCooperativeGesturesOverlay from '../../Components/MapboxCooperativeGesturesOverlay';
import {useFlyToSearchResult} from './hooks/useFlyToSearchResult';
import {locateOnce, useGeolocation} from './hooks/useGeolocation';
import useIsDesktop from '../../hooks/useIsDesktop';
import {useResponsive} from './hooks/useResponsive';
import {enableAll, disableAll} from './utils/mapInteractionController';
import {ZOOM_LEVELS, Z_INDEX} from "./utils";
import {useLoginModalStore, useAuthStore} from "../../stores";
import {useIntl} from "react-intl";
import {useQueryClient} from "@tanstack/react-query";
import {TRAVEL_PINS_QUERY_KEYS} from "./hooks/useTravelPinsApi";
import usePageMeta from "../../hooks/usePageMeta";
import toast from "react-hot-toast";
import useOfflineSync from "./offline/useOfflineSync";
import PendingQueueBar from "./components/Offline/PendingQueueBar";
import InstallHint from "./components/Offline/InstallHint";
import OfflineMapNotice from "./components/Offline/OfflineMapNotice";
import {deleteSnapshot} from "../../offline/travelPinsDb";
import {snapshotKey} from "../../APIs/travel-pins";

// Travel Pins New - Main Component
// Entry point for the new Travel Pins implementation
const TravelPinsNew = () => {
    const intl = useIntl();
    usePageMeta(intl.formatMessage({id: "page_title.travel_pins"}));
    const {mapInstance, isMobileGestureMode, mapRootEl} = useMapStore();
    const isMobile = useResponsive();
    const overlayHideRafRef = React.useRef(null);
    const lastActivityTsRef = React.useRef(0);
    const HIDE_DELAY_MS = 1300;
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const setShowLoginModal = useLoginModalStore((s) => s.setShowLoginModal);
    const queryClient = useQueryClient();

    // 看得到哪些點跟著登入狀態變:登出後畫面上不能還留著只有自己看的點,開著的面板也一起關(決策 24vsz-1 第 18 點)
    // 旅程的影片與文章掛在「旅程的顯示區」(決策 24vsz-1 第 13、14 點)
    React.useEffect(() => registerTripPanelSection('links', TripLinksSection), []);

    const previousIsLoggedInRef = React.useRef(isLoggedIn);
    React.useEffect(() => {
        if (previousIsLoggedInRef.current === isLoggedIn) return;
        previousIsLoggedInRef.current = isLoggedIn;
        if (!isLoggedIn) {
            useModalStore.getState().closeModal();
            ['pins', 'trips'].forEach((name) => deleteSnapshot(snapshotKey(name, true)).catch(() => {}));
        }
        queryClient.resetQueries({queryKey: TRAVEL_PINS_QUERY_KEYS.all});
    }, [isLoggedIn, queryClient]);


    const flyToSearchResult = useFlyToSearchResult();

    // 離線記下的地圖點:打開頁面、回到前景、恢復連線時補送(決策 24vsz-1 第 25 點)
    useOfflineSync();

    // 非公開連結(決策 24vsz-1 第 19 點):網址帶 share 時打開被分享的點或那一趟;旅程的分享開關放進旅程的顯示區
    useShareLinkPage();
    React.useEffect(() => registerTripPanelSection('share-link', TripShareLinkSection), []);

    // Geolocation hook for GPS positioning
    const {isLocating, locationError, getCurrentLocation, clearLocationError} = useGeolocation();

    // Show cooperative gestures overlay when user tries to scroll/page in scroll mode (mobile only)
    React.useEffect(() => {
        if (!mapInstance) return;
        if (!isMobile || isMobileGestureMode !== 'scroll') {
            setShowCooperativeOverlay(false);
            if (overlayHideRafRef.current) {
                cancelAnimationFrame(overlayHideRafRef.current);
                overlayHideRafRef.current = null;
            }
            return;
        }

        const showAndDebounceHide = () => {
            // Show once and extend visibility while user keeps interacting (RAF-based debounce)
            setShowCooperativeOverlay((prev) => true);
            lastActivityTsRef.current = performance.now();
            const tick = (now) => {
                // If user interactions paused for HIDE_DELAY_MS, hide the overlay
                if (now - lastActivityTsRef.current >= HIDE_DELAY_MS) {
                    setShowCooperativeOverlay(false);
                    overlayHideRafRef.current = null;
                    return;
                }
                overlayHideRafRef.current = requestAnimationFrame(tick);
            };

            // Start a RAF loop if not already running
            if (!overlayHideRafRef.current) {
                overlayHideRafRef.current = requestAnimationFrame(tick);
            }
        };

        const onWheel = () => showAndDebounceHide();
        const onTouchMove = () => showAndDebounceHide();

        window.addEventListener('wheel', onWheel, {passive: true});
        window.addEventListener('touchmove', onTouchMove, {passive: true});

        return () => {
            window.removeEventListener('wheel', onWheel);
            window.removeEventListener('touchmove', onTouchMove);
            if (overlayHideRafRef.current) {
                cancelAnimationFrame(overlayHideRafRef.current);
                overlayHideRafRef.current = null;
            }
        };
    }, [mapInstance, isMobileGestureMode, isMobile]);

    // Imperative toggle: disable/enable map interactions, cooperative gestures, and allow page scroll to pass through
    React.useEffect(() => {
        if (!mapInstance) return;
        const m = mapInstance;

        const root = mapRootEl;

        if (isMobile) {
            if (isMobileGestureMode === 'scroll') {
                // Mobile scroll: cooperative on (語意一致)、禁用互動、事件穿透頁面
                try {
                    if (root) root.classList.add('map--pass-through');
                } catch {
                }
                disableAll(m);
            } else {
                // Mobile rotate: cooperative off，啟用互動並確保可旋轉
                try {
                    if (typeof m.setCooperativeGestures === 'function') m.setCooperativeGestures(false);
                } catch {
                }
                enableAll(m);
                try {
                    if (root) root.classList.remove('map--pass-through');
                } catch {
                }
            }
        } else {
            // Desktop：先移除穿透 → 開啟 cooperative → 再啟用互動
            try {
                if (root) root.classList.remove('map--pass-through');
            } catch {
            }

            try {
                if (typeof m.setCooperativeGestures === 'function') {
                    m.setCooperativeGestures(true);
                }
            } catch {
            }

            enableAll(m);
        }

        return () => {
            // no-op; state changes will re-run effect
        };
    }, [mapInstance, mapRootEl, isMobileGestureMode, isMobile]);

    // Handle GPS location button click
    const handleGetCurrentLocation = React.useCallback(() => {
        if (!mapInstance) return;

        getCurrentLocation(({latitude, longitude}) => {
            mapInstance.flyTo({
                center: [longitude, latitude],
                zoom: Math.max(ZOOM_LEVELS.STREET, mapInstance.getZoom()), // Street level, but don't zoom out if already closer
                duration: 2500
            });
        });
    }, [mapInstance, getCurrentLocation]);

    const [showCooperativeOverlay, setShowCooperativeOverlay] = React.useState(false);

    const isDesktop = useIsDesktop();
    const [isLocatingPin, setIsLocatingPin] = React.useState(false);
    const locatingPinRef = React.useRef(false);

    const openNewPinForm = React.useCallback((draft) => {
        try {
            const targetZoom = Math.max(ZOOM_LEVELS.STREET, mapInstance?.getZoom?.() || ZOOM_LEVELS.STREET);
            mapInstance?.flyTo({center: draft.coordinates, zoom: targetZoom, duration: 1200});
        } catch {}
        useModalStore.getState().openModal('form', {draft});
    }, [mapInstance]);

    // 貓掌鈕(決策 24vsz-1 第 2、7 點):手機寬直接用手機定位當新點的位置,並記下按下的那一刻(recorded_at);
    // 拿不到定位就退回地圖畫面中心、表單上提示位置可能要調。電腦寬照舊以地圖畫面中心開表單、不定位;不記時間是票 39vsz 驗收定的範圍。
    // 地圖底圖載不到(例如沒有網路)時照樣用手機定位記一筆;連定位也拿不到才講明(決策 24vsz-1 第 25 點)
    const handlePlacePin = React.useCallback(async () => {
        if (locatingPinRef.current) return;

        if (!isLoggedIn) {
            try { setShowLoginModal(true); } catch {}
            return;
        }

        const center = mapInstance?.getCenter?.();
        const centerCoordinates = center ? [center.lng, center.lat] : null;

        if (isDesktop && centerCoordinates) {
            openNewPinForm({coordinates: centerCoordinates});
            return;
        }

        const recordedAt = new Date().toISOString();
        locatingPinRef.current = true;
        setIsLocatingPin(true);
        const spot = await locateOnce();
        locatingPinRef.current = false;
        setIsLocatingPin(false);

        if (!spot && !centerCoordinates) {
            toast.error(intl.formatMessage({id: 'travel_pins.offline.no_location'}));
            return;
        }
        const capturedAt = isDesktop ? {} : {recorded_at: recordedAt};
        openNewPinForm(spot
            ? {coordinates: [spot.longitude, spot.latitude], ...capturedAt}
            : {coordinates: centerCoordinates, ...capturedAt, locationFallback: true});
    }, [intl, isDesktop, isLoggedIn, mapInstance, openNewPinForm, setShowLoginModal]);

    // 清單(決策 24vsz-1 第 21 點):手機寬上方「地圖 / 清單」切換,選清單時清單佔滿原本地圖的區域、地圖區塊(連同浮動按鈕)
    // 藏起來但不卸下,地圖不必重新載入;電腦寬清單固定在左欄、地圖在右邊。
    const view = useListStore((s) => s.view);
    const showList = isDesktop || view === 'list';
    const hideMap = !isDesktop && view === 'list';

    // 手機寬地圖從藏起來切回來時重新量一次大小
    React.useEffect(() => {
        if (!hideMap) {
            try { mapInstance?.resize?.(); } catch {}
        }
    }, [hideMap, mapInstance]);

    // 離開地圖頁時清單回到預設(地圖、沒選旅程、不在選取模式)
    React.useEffect(() => () => useListStore.getState().reset(), []);

    // 整個頁面佔滿頁首與底部導覽之間,用 100dvh 扣掉兩者的高度與安全區(決策 23vsz-1 第 3 點)。
    return (
        <>
            <div
                data-testid="travel-pins-page"
                className="flex flex-col h-[calc(100dvh-3.5rem-56px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-4rem-env(safe-area-inset-top))]"
            >
                <PendingQueueBar/>
                <InstallHint/>
                <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                {!isDesktop && <ViewToggle/>}
                {showList && (
                    <aside
                        data-testid="travel-pins-list"
                        aria-label={intl.formatMessage({id: 'travel_pins.list.view_list'})}
                        className="min-h-0 flex-1 bg-white lg:w-96 lg:flex-none lg:border-r lg:border-slate-200"
                    >
                        <PinList/>
                    </aside>
                )}
                <div
                    data-testid="travel-pins-map-area"
                    hidden={hideMap}
                    className="relative isolate overflow-hidden min-h-0 flex-1"
                >
                    <MapContainer/>
                    <MapLoadingIndicator/>

                    {/* 搜尋框浮在地圖上方、不在全站頁首(決策 23vsz-1 第 5 點) */}
                    <div
                        className="absolute top-3 inset-x-3 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:inset-x-auto lg:left-6 lg:top-4 lg:w-96"
                        style={{zIndex: Z_INDEX.SEARCH}}
                    >
                        <TravelPinsSearchBar onLocationSelect={flyToSearchResult}/>
                    </div>

                    <PinNotFoundNotice/>
                    <ShareLinkNotice/>

                    <MobileGestureToggle/>

                    {/* SymbolLayer-based pins (no backside flicker) */}
                    <SymbolsManager/>

                    {isLoggedIn && (
                        <PlacePinButton
                            onPlacePin={handlePlacePin}
                            disabled={!mapInstance && !navigator.geolocation}
                            isLocating={isLocatingPin}
                        />
                    )}
                    <LocationButton
                        isLocating={isLocating}
                        locationError={locationError}
                        onGetCurrentLocation={handleGetCurrentLocation}
                        onClearLocationError={clearLocationError}
                    />

                    <MapboxCooperativeGesturesOverlay
                        show={showCooperativeOverlay}
                        onDismiss={() => setShowCooperativeOverlay(false)}
                        containerEl={mapRootEl}
                    />

                    <TripRoute/>
                    <SelectedTripCard/>
                    <OfflineMapNotice/>
                </div>
                </div>
            </div>

            <PinSheet/>
        </>
    );
};

export default TravelPinsNew;
