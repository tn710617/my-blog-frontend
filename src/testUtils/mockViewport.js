import {DESKTOP_QUERY, WIDE_DESKTOP_QUERY} from "../hooks/useIsDesktop";

// 'mobile' / 'laptop' / 'desktop' 對應 useIsDesktop 與 useIsWideDesktop 的兩條分界(決策 23vsz-1 第 2、6 點)。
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
