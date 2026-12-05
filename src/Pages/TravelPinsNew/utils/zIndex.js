// Z-index hierarchy for Travel Pins New implementation
// Lower values appear behind higher values

export const Z_INDEX = {
    // Base map layer
    MAP: 0,

    // Map markers and overlays
    MARKERS: 100,
    MARKER_HOVER: 110,

    // Popups (display windows)
    POPUP: 1400,

    // Background overlay (modal backdrop)
    OVERLAY: 1200,

    // Modals (forms, confirmations, photo viewer)
    MODAL: 1600,

    // Mobile gesture notifications/warnings
    MAPBOX_GESTURE_OVERLAY: 900,

    // Location and control buttons (below overlay root)
    GPS_BUTTON: 1000,

    // 浮在地圖上方的搜尋框(與它的下拉結果)要蓋過浮動按鈕
    SEARCH: 1100,
    LOCATION_ERROR_TOAST: 1550,

    // Highest priority elements (toast notifications, etc.)
    TOAST: 2000,
};

// Helper function to get z-index value
export const getZIndex = (layer) => Z_INDEX[layer] || 0;

// Helper function to get inline style with z-index
export const withZIndex = (layer, additionalStyles = {}) => ({
    zIndex: getZIndex(layer),
    ...additionalStyles,
});
