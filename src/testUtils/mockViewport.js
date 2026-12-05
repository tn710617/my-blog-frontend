import {DESKTOP_QUERY} from "../hooks/useIsDesktop";

// 測試用:讓 useIsDesktop 把畫面當成手機寬('mobile')或電腦寬('desktop')。jsdom 沒有 matchMedia。
export function mockViewport(kind) {
    const isDesktop = kind === "desktop"
    window.matchMedia = (query) => ({
        matches: query === DESKTOP_QUERY ? isDesktop : false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
    })
}

export function resetViewport() {
    delete window.matchMedia
}
