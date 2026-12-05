import React from 'react';
import {useMapStore} from './stores/mapStore';
import {useModalStore} from './stores/modalStore';
import MapContainer from './components/MapContainer';
import MapLoadingIndicator from './components/MapLoadingIndicator';
import MobileGestureToggle from './components/MobileGestureToggle';
import SymbolsManager from './components/SymbolsManager';
import OverlayRoot from './components/OverlayRoot';
import PinSheet from './components/PinSheet';
import TravelPinsSearchBar from './components/TravelPinsSearchBar';
import LocationButton from './components/LocationButton';
import PlacePinButton from './components/PlacePinButton';
import MapboxCooperativeGesturesOverlay from '../../Components/MapboxCooperativeGesturesOverlay';
import {useKeyboardHandlers} from './hooks/useKeyboardHandlers';
import {useFlyToSearchResult} from './hooks/useFlyToSearchResult';
import {useGeolocation} from './hooks/useGeolocation';
import {useResponsive} from './hooks/useResponsive';
import {enableAll, disableAll} from './utils/mapInteractionController';
import {ZOOM_LEVELS, Z_INDEX} from "./utils";
import {useLoginModalStore, useAuthStore} from "../../stores";
import {useIntl} from "react-intl";
import usePageMeta from "../../hooks/usePageMeta";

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

    // 照片放大畫面的 Esc(其餘彈出視窗在 PinSheet,Esc 由底部面板自己處理)
    useKeyboardHandlers();

    // 地圖頁搜尋框選了結果,地圖飛過去
    const flyToSearchResult = useFlyToSearchResult();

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

    const handlePlacePinAtCenter = React.useCallback(() => {
        if (!mapInstance) return;

        if (!isLoggedIn) {
            try { setShowLoginModal(true); } catch {}
            return;
        }

        const center = mapInstance.getCenter?.();
        if (!center) return;

        const targetZoom = Math.max(ZOOM_LEVELS.STREET, mapInstance.getZoom?.() || ZOOM_LEVELS.STREET);
        try {
            mapInstance.flyTo({
                center: [center.lng, center.lat],
                zoom: targetZoom,
                duration: 1200
            });
        } catch {}

        try {
            const draft = { coordinates: [center.lng, center.lat] };
            // open form modal with draft (consistent with map background click)
            useModalStore.getState().openModal('form', { draft });
        } catch (err) {
            console.error('Failed to open pin form from center button:', err);
        }
    }, [isLoggedIn, mapInstance, setShowLoginModal]);

    // 地圖區塊佔滿頁首與底部導覽之間(決策 23vsz-1 第 3 點,票 32vsz):
    // 手機寬扣掉細頁首(h-14)與底部五格(56px),電腦寬只扣上方導覽(lg:h-16);兩邊都再扣瀏海 / 底部橫條的安全區。
    // 用 100dvh,網址列伸縮時跟著變,底部的浮動按鈕不被吃掉。數字跟著 Nav/index.jsx 與 Nav/MainNavLinks.jsx 的高度走。
    // isolate 讓裡面那些很大的 z-index(utils/zIndex.js)只在地圖區塊內比,不會蓋過頁首、底部導覽與底部面板。
    return (
        <>
            <div
                data-testid="travel-pins-map-area"
                className="relative isolate overflow-hidden h-[calc(100dvh-3.5rem-56px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-4rem-env(safe-area-inset-top))]"
            >
                <MapContainer/>
                <MapLoadingIndicator/>

                {/* 搜尋框浮在地圖上方(決策 23vsz-1 第 5 點):手機寬左右各留一點、電腦寬靠左上固定寬度 */}
                <div
                    className="absolute top-3 inset-x-3 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:inset-x-auto lg:left-6 lg:top-4 lg:w-96"
                    style={{zIndex: Z_INDEX.SEARCH}}
                >
                    <TravelPinsSearchBar onLocationSelect={flyToSearchResult}/>
                </div>

                <MobileGestureToggle/>

                {/* SymbolLayer-based pins (no backside flicker) */}
                <SymbolsManager/>

                {isLoggedIn && (
                    <PlacePinButton
                        onPlacePin={handlePlacePinAtCenter}
                        disabled={!mapInstance}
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
            </div>

            <PinSheet/>
            <OverlayRoot/>
        </>
    );
};

export default TravelPinsNew;
