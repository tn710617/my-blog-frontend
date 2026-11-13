// 決策 17-1 第 3 點(票 12):只看文章的人不必下載地圖、文章編輯器、錢包登入的程式。
// 打包工具會把「從 src/main.jsx 出發、只沿著靜態 import 走得到的」模組全放進入口那一包,
// 所以這裡沿同一條路走一遍:走得到下面任一個套件,這條測試就紅。
// 用 import() 動態載入、React.lazy 載入的模組不算(它們會被拆成另外的包)。
import fs from 'node:fs'
import path from 'node:path'

const SRC = path.resolve(process.cwd(), 'src')

const HEAVY_PACKAGES = [
  'mapbox-gl',
  'react-map-gl',
  '@uiw/react-codemirror',
  '@codemirror/',
  '@replit/codemirror-vim',
  'codemirror',
  '@walletconnect/',
  'ethers',
  'mermaid',
]

// import x from '…' / import {a, b} from '…' / import '…' / export {…} from '…' / export * from '…'
// 「import(」動態載入的形狀被 [\w*${}\s,] 排除在外。
const STATIC_IMPORT = /\bimport\s+(?:[\w*${}\s,]+?\s*from\s*)?['"]([^'"]+)['"]|\bexport\s*(?:\*|\{[^}]*\})\s*from\s*['"]([^'"]+)['"]/g

const EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '/index.js', '/index.jsx', '/index.ts', '/index.tsx']

function resolveLocal(fromFile, specifier) {
  let base
  if (specifier.startsWith('.')) base = path.resolve(path.dirname(fromFile), specifier)
  else if (specifier.startsWith('@/') || specifier.startsWith('src/')) base = path.join(SRC, specifier.replace(/^(@|src)\//, ''))
  else return null
  for (const ext of EXTENSIONS) {
    const candidate = base + ext
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
  }
  throw new Error(`cannot resolve ${specifier} from ${fromFile}`)
}

function staticGraph(entry) {
  const seen = new Set()
  const packages = new Map() // package specifier -> first file that imports it
  const queue = [entry]
  while (queue.length) {
    const file = queue.pop()
    if (seen.has(file)) continue
    seen.add(file)
    if (!/\.(jsx?|tsx?)$/.test(file)) continue
    const source = fs.readFileSync(file, 'utf8')
    for (const match of source.matchAll(STATIC_IMPORT)) {
      const specifier = match[1] || match[2]
      const local = resolveLocal(file, specifier)
      if (local) queue.push(local)
      else if (!packages.has(specifier)) packages.set(specifier, path.relative(SRC, file))
    }
  }
  return {files: seen, packages}
}

describe('entry bundle (src/main.jsx static imports)', () => {
  const {files, packages} = staticGraph(path.join(SRC, 'main.jsx'))

  it('walks the app shell', () => {
    // 走得到 App 與 Layout,才代表這道檢查真的有沿著 import 走,而不是一開始就停了
    expect(files.has(path.join(SRC, 'App.jsx'))).toBe(true)
    expect(files.has(path.join(SRC, 'Components/Layout.jsx'))).toBe(true)
  })

  it.each(HEAVY_PACKAGES)('does not statically reach %s', (heavy) => {
    const hits = [...packages].filter(([specifier]) => specifier === heavy || specifier.startsWith(heavy.endsWith('/') ? heavy : heavy + '/'))
    expect(hits.map(([specifier, file]) => `${file} imports ${specifier}`)).toEqual([])
  })
})
