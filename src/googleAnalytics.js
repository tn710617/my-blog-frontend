// Google Analytics 的啟動碼(決策 14-1 第 2 點,票 05):原本是 index.html 裡的內嵌 script,
// 搬進打包的程式後,CSP 的 script-src 才能拿掉 'unsafe-inline'。
// 沒有 GA 編號(開發環境 VITE_GA_ID 是空的)就什麼都不載。守它的是 src/__tests__/googleAnalytics.test.js。
// 帶非公開連結打開的旅遊地圖頁不載 GA:GA 會把整個網址(含識別碼)送到 Google(決策 24vsz-1 第 19 點)。
const isPrivateShareUrl = (location) =>
    location.pathname === '/travel-pins-new' && new URLSearchParams(location.search).has('share')

export function startGoogleAnalytics(gaId, location = window.location) {
    if (!gaId || isPrivateShareUrl(location)) return

    window.dataLayer = window.dataLayer || []
    // 照 Google 那段啟動碼的形狀推 arguments 物件,不改成陣列:gtag.js 讀 dataLayer 時把兩者當不同的東西處理
    window.gtag = function gtag() {
        window.dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    window.gtag('config', gaId)

    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`
    document.head.appendChild(script)
}
