import fs from 'node:fs'
import path from 'node:path'
import {startGoogleAnalytics} from '../googleAnalytics'

// 票 05 驗收第 4 條(決策 14-1 第 2 點):GA 啟動碼由打包的程式載入,首頁不留內嵌 script,
// CSP 的 script-src 才能拿掉 'unsafe-inline'。
const root = path.resolve(__dirname, '../..')

const gtagScripts = () => [...document.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]')]

describe('startGoogleAnalytics', () => {
    afterEach(() => {
        gtagScripts().forEach((script) => script.remove())
        delete window.dataLayer
        delete window.gtag
    })

    it('有 GA 編號時載入 gtag.js,並排好 js 與 config 兩道指令', () => {
        startGoogleAnalytics('G-TEST123')

        const scripts = gtagScripts()
        expect(scripts).toHaveLength(1)
        expect(scripts[0].src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST123')
        expect(scripts[0].async).toBe(true)

        // gtag.js 只認 arguments 物件(不認陣列),所以比對的是 arguments 的內容
        const commands = window.dataLayer.map((entry) => Array.from(entry))
        expect(commands[0][0]).toBe('js')
        expect(commands[0][1]).toBeInstanceOf(Date)
        expect(commands[1]).toEqual(['config', 'G-TEST123'])
        expect(Object.prototype.toString.call(window.dataLayer[0])).toBe('[object Arguments]')
        expect(typeof window.gtag).toBe('function')
    })

    it('帶非公開連結的旅遊地圖頁不載 GA,識別碼不送到 Google(決策 24vsz-1 第 19 點)', () => {
        startGoogleAnalytics('G-TEST123', {pathname: '/travel-pins-new', search: '?share=AbC123'})

        expect(gtagScripts()).toHaveLength(0)
        expect(window.dataLayer).toBeUndefined()

        startGoogleAnalytics('G-TEST123', {pathname: '/travel-pins-new', search: '?pin=3'})
        expect(gtagScripts()).toHaveLength(1)
    })

    it.each([undefined, ''])('GA 編號是 %j 時什麼都不載(開發環境沒有設)', (gaId) => {
        startGoogleAnalytics(gaId)

        expect(gtagScripts()).toHaveLength(0)
        expect(window.dataLayer).toBeUndefined()
    })
})

describe('首頁 index.html', () => {
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8')

    it('沒有內嵌 script(每一個 <script> 都帶 src)', () => {
        const scriptTags = indexHtml.match(/<script\b[^>]*>/g) ?? []
        expect(scriptTags.length).toBeGreaterThan(0)
        scriptTags.forEach((tag) => expect(tag).toMatch(/\ssrc=/))
    })

    it('進入點 main.jsx 呼叫 startGoogleAnalytics 並傳入 VITE_GA_ID', () => {
        const mainJsx = fs.readFileSync(path.join(root, 'src/main.jsx'), 'utf8')
        expect(mainJsx).toMatch(/startGoogleAnalytics\(import\.meta\.env\.VITE_GA_ID\)/)
    })
})
