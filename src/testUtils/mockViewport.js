import {DESKTOP_QUERY, WIDE_DESKTOP_QUERY} from "../hooks/useIsDesktop";

// 測試用:讓 useIsDesktop / useIsWideDesktop 把畫面當成手機寬('mobile')、電腦寬 1024~1279('laptop')
// 或電腦寬 1280 以上('desktop')。jsdom 沒有 matchMedia。
const MATCHES = {
    mobile: {[DESKTOP_QUERY]: false, [WIDE_DESKTOP_QUERY]: false},
    laptop: {[DESKTOP_QUERY]: true, [WIDE_DESKTOP_QUERY]: false},
    desktop: {[DESKTOP_QUERY]: true, [WIDE_DESKTOP_QUERY]: true},
}

export function mockViewport(kind) {
    const matches = MATCHES[kind]
    if (!matches) throw new Error(`mockViewport: 不認得 ${kind}`)
    window.matchMedia = (query) => ({
        matches: matches[query] ?? false,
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
