import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'

export const OFFLINE_PAGE_MODULE = 'src/Pages/TravelPinsNew/index.jsx'
export const SW_SOURCE = 'src/serviceWorker/sw.js'

export const SHELL_FILES = ['/index.html', '/manifest.webmanifest', '/favicon-2.png', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png']

const chunksOf = (bundle) => Object.values(bundle).filter((item) => item.type === 'chunk')

export function collectPrecache(bundle, pageModule = OFFLINE_PAGE_MODULE) {
    const chunks = chunksOf(bundle)
    const page = chunks.find((chunk) => chunk.facadeModuleId?.replace(/\\/g, '/').endsWith(`/${pageModule}`))
    if (!page) return null
    const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
    const files = new Set()
    const visit = (chunk) => {
        if (!chunk || files.has(chunk.fileName)) return
        files.add(chunk.fileName)
        chunk.viteMetadata?.importedCss?.forEach((file) => files.add(file))
        chunk.viteMetadata?.importedAssets?.forEach((file) => files.add(file))
        chunk.imports.forEach((file) => visit(byFile.get(file)))
    }
    chunks.filter((chunk) => chunk.isEntry).forEach(visit)
    visit(page)
    return [...SHELL_FILES, ...[...files].sort().map((file) => `/${file}`)]
}

export function serviceWorkerSource(precache, body) {
    const version = createHash('sha256').update(precache.join('\n')).update(body).digest('hex').slice(0, 12)
    return `self.__PRECACHE__ = ${JSON.stringify(precache)};\nself.__CACHE_VERSION__ = ${JSON.stringify(version)};\n${body}`
}

// 找不到旅遊地圖頁那一包就讓建置失敗:沒有它,沒網路時那一頁打不開(決策 24vsz-1 第 25 點)
export default function precachePlugin() {
    let root = process.cwd()
    return {
        name: 'travel-pins-offline-precache',
        apply: 'build',
        configResolved(config) {
            root = config.root
        },
        generateBundle(_options, bundle) {
            const precache = collectPrecache(bundle)
            if (!precache) this.error(`offline precache: no chunk for ${OFFLINE_PAGE_MODULE}`)
            const body = fs.readFileSync(path.join(root, SW_SOURCE), 'utf8')
            this.emitFile({type: 'asset', fileName: 'sw.js', source: serviceWorkerSource(precache, body)})
        },
    }
}
