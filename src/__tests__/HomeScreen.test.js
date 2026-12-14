import fs from 'node:fs'
import path from 'node:path'

// 票 31vsz 驗收第 5 條(決策 23vsz-1 第 4 點):網站可加到手機主畫面。
// public/ 底下的檔由 Vite 原樣複製進正式建置的輸出(build/),index.html 是建置的進入點。
const root = path.resolve(__dirname, '../..')
const publicDir = path.join(root, 'public')
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8')

const pngSize = (file) => {
    const buffer = fs.readFileSync(file)
    expect(buffer.subarray(1, 4).toString('latin1')).toBe('PNG')
    return `${buffer.readUInt32BE(16)}x${buffer.readUInt32BE(20)}`
}

describe('加到主畫面的描述檔', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf8'))

    it('有網站名稱、全螢幕(沒有網址列)打開', () => {
        expect(manifest.name).toBe('Learn or Die')
        expect(manifest.short_name).toBeTruthy()
        expect(manifest.display).toBe('standalone')
    })

    it('從主畫面圖示打開直接進旅遊地圖頁,網站首頁的路由照舊是文章列表(決策 24vsz-1 第 25 點)', () => {
        expect(manifest.start_url).toBe('/travel-pins-new')
        expect(manifest.scope).toBe('/')
        const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8')
        expect(app).toMatch(/<Route path=\{"\/travel-pins-new"\} element=\{<TravelPinsNew\/>\}\/>/)
        expect(app).toMatch(/<Route path=\{"\/"\} element=\{<Posts\/>\}\/>/)
        expect(app).toMatch(/const Posts = lazy\(\(\) => import\("\.\/Pages\/Posts"\)\)/)
    })

    it.each(['192x192', '512x512'])('有 %s 的圖示,而且檔案真的是那個尺寸', (size) => {
        const icon = manifest.icons.find((item) => item.sizes === size)
        expect(icon).toBeTruthy()
        expect(pngSize(path.join(publicDir, icon.src))).toBe(size)
    })

    it('首頁 HTML 指向描述檔', () => {
        expect(indexHtml).toMatch(/<link rel="manifest" href="\/manifest\.webmanifest"\/>/)
    })
})

describe('蘋果手機的主畫面圖示', () => {
    it('首頁 HTML 指向 180×180 的主畫面圖示', () => {
        const match = indexHtml.match(/<link rel="apple-touch-icon" href="([^"]+)"\/>/)
        expect(match).toBeTruthy()
        expect(pngSize(path.join(publicDir, match[1]))).toBe('180x180')
    })
})

describe('手機 App 體驗的全站設定', () => {
    it('viewport 帶 viewport-fit=cover,沒有擋使用者放大', () => {
        const viewport = indexHtml.match(/<meta name="viewport" content="([^"]+)"\/>/)[1]
        expect(viewport).toContain('viewport-fit=cover')
        expect(viewport).not.toMatch(/user-scalable=no|maximum-scale=1/)
    })

    it('狀態列顏色亮色、暗色各一行,與描述檔同色', () => {
        const light = indexHtml.match(/<meta name="theme-color" media="\(prefers-color-scheme: light\)" content="([^"]+)"\/>/)
        const dark = indexHtml.match(/<meta name="theme-color" media="\(prefers-color-scheme: dark\)" content="([^"]+)"\/>/)
        expect(light?.[1]).toBe(manifestThemeColor())
        expect(dark?.[1]).toBe(manifestThemeColor())
    })
})

function manifestThemeColor() {
    return JSON.parse(fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf8')).theme_color
}
