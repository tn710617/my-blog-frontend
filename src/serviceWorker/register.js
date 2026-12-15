// 只在正式建置註冊:開發模式的模組不是建置產物,存下來反而讓改過的程式不生效(決策 24vsz-1 第 25 點)
export function registerServiceWorker({enabled = import.meta.env.PROD, nav = globalThis.navigator, win = globalThis.window} = {}) {
    if (!enabled || !nav?.serviceWorker || !win) return false
    const register = () => nav.serviceWorker.register('/sw.js').catch(() => {})
    if (win.document?.readyState === 'complete') register()
    else win.addEventListener('load', register, {once: true})
    return true
}
