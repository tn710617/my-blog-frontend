import fs from 'node:fs'
import path from 'node:path'
import precachePlugin, {collectPrecache, OFFLINE_PAGE_MODULE, serviceWorkerSource, SHELL_FILES, SW_SOURCE} from '../serviceWorker/precachePlugin'
import {registerServiceWorker} from '../serviceWorker/register'

// 沒有網路時旅遊地圖頁打得開:建置時產生的 sw.js 預先存下入口與旅遊地圖頁靜態 import 到的每一包(決策 24vsz-1 第 25 點)

const root = path.resolve(__dirname, '../..')
const swBody = fs.readFileSync(path.join(root, SW_SOURCE), 'utf8')

const chunk = (fileName, extra = {}) => ({
    type: 'chunk', fileName, isEntry: false, imports: [], dynamicImports: [], facadeModuleId: null,
    viteMetadata: {importedCss: new Set(), importedAssets: new Set()}, ...extra,
})

// 文章頁那一包不預先存:離線可用只涵蓋旅遊地圖頁(決策 24vsz-1 第 25 點)
const fakeBundle = () => ({
    'static/js/index.aaa.js': chunk('static/js/index.aaa.js', {
        isEntry: true, facadeModuleId: '/app/index.html', imports: ['static/js/vendor.bbb.js'],
        dynamicImports: ['static/js/index.ccc.js', 'static/js/index.ddd.js'],
        viteMetadata: {importedCss: new Set(['static/css/index.eee.css']), importedAssets: new Set()},
    }),
    'static/js/vendor.bbb.js': chunk('static/js/vendor.bbb.js'),
    'static/js/index.ccc.js': chunk('static/js/index.ccc.js', {
        facadeModuleId: `/app/${OFFLINE_PAGE_MODULE}`, imports: ['static/js/mapbox-gl.fff.js', 'static/js/vendor.bbb.js'],
        viteMetadata: {importedCss: new Set(['static/css/index.ggg.css']), importedAssets: new Set(['static/media/paw.hhh.png'])},
    }),
    'static/js/mapbox-gl.fff.js': chunk('static/js/mapbox-gl.fff.js', {
        viteMetadata: {importedCss: new Set(['static/css/mapbox-gl.iii.css']), importedAssets: new Set()},
    }),
    'static/js/index.ddd.js': chunk('static/js/index.ddd.js', {facadeModuleId: '/app/src/Pages/Posts/index.jsx', imports: ['static/js/mermaid.jjj.js']}),
    'static/js/mermaid.jjj.js': chunk('static/js/mermaid.jjj.js'),
    'static/css/index.eee.css': {type: 'asset', fileName: 'static/css/index.eee.css'},
})

describe('建置時預先存下的清單', () => {
    it('入口與旅遊地圖頁、以及它們靜態 import 到的每一包程式與樣式都在;別的頁不在', () => {
        const list = collectPrecache(fakeBundle())

        expect(list).toEqual(expect.arrayContaining([
            '/index.html',
            '/static/js/index.aaa.js', '/static/js/vendor.bbb.js', '/static/css/index.eee.css',
            '/static/js/index.ccc.js', '/static/css/index.ggg.css', '/static/media/paw.hhh.png',
            '/static/js/mapbox-gl.fff.js', '/static/css/mapbox-gl.iii.css',
        ]))
        expect(list).not.toContain('/static/js/index.ddd.js')
        expect(list).not.toContain('/static/js/mermaid.jjj.js')
        expect(new Set(list).size).toBe(list.length)
    })

    it('加到主畫面用的描述檔與圖示也在,而且 public/ 裡真的有這些檔', () => {
        expect(collectPrecache(fakeBundle())).toEqual(expect.arrayContaining(SHELL_FILES))
        SHELL_FILES.filter((file) => file !== '/index.html').forEach((file) => {
            expect(fs.existsSync(path.join(root, 'public', file))).toBe(true)
        })
        expect(fs.existsSync(path.join(root, 'index.html'))).toBe(true)
    })

    it('找不到旅遊地圖頁那一包:建置失敗,不產生一支沒用的 sw.js', () => {
        const bundle = fakeBundle()
        delete bundle['static/js/index.ccc.js']
        const plugin = precachePlugin()
        plugin.configResolved({root})
        const context = {error: vi.fn((message) => { throw new Error(message) }), emitFile: vi.fn()}

        expect(() => plugin.generateBundle.call(context, {}, bundle)).toThrow(OFFLINE_PAGE_MODULE)
        expect(context.emitFile).not.toHaveBeenCalled()
    })

    it('建置設定裡掛著這支外掛,建置時把 sw.js 放在網站根目錄', () => {
        const config = fs.readFileSync(path.join(root, 'vite.config.js'), 'utf8')
        expect(config).toContain("import precachePlugin from './src/serviceWorker/precachePlugin.js'")
        expect(config).toMatch(/plugins: \[[\s\S]*\bprecachePlugin\(\),[\s\S]*\]/)

        const plugin = precachePlugin()
        expect(plugin.apply).toBe('build')
        plugin.configResolved({root})
        const context = {error: vi.fn(), emitFile: vi.fn()}
        plugin.generateBundle.call(context, {}, fakeBundle())
        const emitted = context.emitFile.mock.calls[0][0]
        expect(emitted).toEqual(expect.objectContaining({type: 'asset', fileName: 'sw.js'}))
        expect(emitted.source).toContain('"/static/js/index.ccc.js"')
    })

    it('實際的旅遊地圖頁就是 App.jsx 用 lazy 載入的那一個模組', () => {
        expect(fs.existsSync(path.join(root, OFFLINE_PAGE_MODULE))).toBe(true)
        expect(fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8')).toContain('lazy(() => import("./Pages/TravelPinsNew"))')
    })
})

const ORIGIN = 'https://blog.test'

const fakeCaches = () => {
    const stores = new Map()
    const keyOf = (request) => (typeof request === 'string' ? request : new URL(request.url).pathname)
    return {
        stores,
        open: async (name) => {
            if (!stores.has(name)) stores.set(name, new Map())
            const store = stores.get(name)
            return {
                addAll: async (urls) => urls.forEach((url) => store.set(url, {cached: url})),
                match: async (request) => store.get(keyOf(request)),
                put: async (request, response) => store.set(keyOf(request), response),
            }
        },
        keys: async () => [...stores.keys()],
        delete: async (name) => stores.delete(name),
    }
}

const startWorker = (precache, fetchImpl) => {
    const listeners = {}
    const self = {
        location: {origin: ORIGIN},
        addEventListener: (type, fn) => { listeners[type] = fn },
        skipWaiting: vi.fn(async () => {}),
        clients: {claim: vi.fn(async () => {})},
    }
    const caches = fakeCaches()
    new Function('self', 'caches', 'fetch', serviceWorkerSource(precache, swBody))(self, caches, fetchImpl)
    const fire = async (type, init) => {
        let pending
        const event = {...init, waitUntil: (p) => { pending = p }, respondWith: (p) => { pending = p }}
        listeners[type](event)
        return {handled: pending !== undefined, result: await pending}
    }
    return {self, caches, fire}
}

const request = (pathname, {mode = 'cors', method = 'GET', origin = ORIGIN} = {}) => ({url: `${origin}${pathname}`, mode, method})
const offline = () => Promise.reject(new TypeError('Failed to fetch'))

describe('sw.js:沒有網路時接管請求', () => {
    const PRECACHE = ['/index.html', '/static/js/index.aaa.js', '/static/js/index.ccc.js', '/static/css/index.ggg.css']

    it('安裝時把清單上的每一個檔存起來', async () => {
        const worker = startWorker(PRECACHE, offline)
        await worker.fire('install', {})
        const [store] = [...worker.caches.stores.values()]
        expect([...store.keys()]).toEqual(PRECACHE)
        expect(worker.self.skipWaiting).toHaveBeenCalled()
    })

    it('沒有網路時打開旅遊地圖頁(或任何一頁):回存下來的 index.html', async () => {
        const worker = startWorker(PRECACHE, offline)
        await worker.fire('install', {})

        const {result} = await worker.fire('fetch', {request: request('/travel-pins-new', {mode: 'navigate'})})
        expect(result).toEqual({cached: '/index.html'})
    })

    it('有網路時打開頁面:用網路回來的那一份,部署後的新版立刻生效', async () => {
        const fresh = {fresh: true}
        const worker = startWorker(PRECACHE, vi.fn(async () => fresh))
        await worker.fire('install', {})

        const {result} = await worker.fire('fetch', {request: request('/travel-pins-new', {mode: 'navigate'})})
        expect(result).toBe(fresh)
    })

    it('程式與樣式先用存下的,沒有網路也拿得到', async () => {
        const network = vi.fn(offline)
        const worker = startWorker(PRECACHE, network)
        await worker.fire('install', {})

        const {result} = await worker.fire('fetch', {request: request('/static/js/index.ccc.js')})
        expect(result).toEqual({cached: '/static/js/index.ccc.js'})
        expect(network).not.toHaveBeenCalled()
    })

    it('沒存過的程式:向網路拿,拿到就存起來,下次離線也有', async () => {
        const response = {ok: true, clone: () => ({copy: '/static/js/other.js'})}
        const worker = startWorker(PRECACHE, vi.fn(async () => response))
        await worker.fire('install', {})

        expect((await worker.fire('fetch', {request: request('/static/js/other.js')})).result).toBe(response)
        await new Promise((resolve) => setTimeout(resolve, 0))
        const [store] = [...worker.caches.stores.values()]
        expect(store.get('/static/js/other.js')).toEqual({copy: '/static/js/other.js'})
    })

    it('別的網域(後端 API、地圖)與寫入的請求不接管', async () => {
        const worker = startWorker(PRECACHE, offline)
        expect((await worker.fire('fetch', {request: request('/api/v1/travel-pins', {origin: 'https://blog-api.test'})})).handled).toBe(false)
        expect((await worker.fire('fetch', {request: request('/static/js/index.ccc.js', {method: 'POST'})})).handled).toBe(false)
    })

    it('新版啟用時刪掉舊版存的那一份,不動別的快取', async () => {
        const worker = startWorker(PRECACHE, offline)
        await worker.caches.open('learn-or-die-offline-old')
        await worker.caches.open('someone-else')
        await worker.fire('install', {})
        await worker.fire('activate', {})

        const names = [...worker.caches.stores.keys()]
        expect(names).not.toContain('learn-or-die-offline-old')
        expect(names).toContain('someone-else')
        expect(names.filter((name) => name.startsWith('learn-or-die-offline-'))).toHaveLength(1)
    })
})

describe('註冊', () => {
    const fakeWindow = (readyState) => {
        const listeners = {}
        return {document: {readyState}, addEventListener: (type, fn) => { listeners[type] = fn }, listeners}
    }

    it('正式建置:頁面載完後註冊 /sw.js', () => {
        const register = vi.fn(async () => ({}))
        const win = fakeWindow('loading')
        expect(registerServiceWorker({enabled: true, nav: {serviceWorker: {register}}, win})).toBe(true)
        expect(register).not.toHaveBeenCalled()
        win.listeners.load()
        expect(register).toHaveBeenCalledWith('/sw.js')
    })

    it('開發模式或瀏覽器不支援:不註冊', () => {
        const register = vi.fn(async () => ({}))
        expect(registerServiceWorker({enabled: false, nav: {serviceWorker: {register}}, win: fakeWindow('complete')})).toBe(false)
        expect(registerServiceWorker({enabled: true, nav: {}, win: fakeWindow('complete')})).toBe(false)
        expect(register).not.toHaveBeenCalled()
    })

    it('入口 main.jsx 呼叫它', () => {
        const main = fs.readFileSync(path.join(root, 'src/main.jsx'), 'utf8')
        expect(main).toMatch(/^registerServiceWorker\(\);$/m)
    })
})
