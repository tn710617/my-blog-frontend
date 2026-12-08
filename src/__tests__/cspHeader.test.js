import fs from 'node:fs'
import path from 'node:path'

// 票 05(決策 11-1 第二階段、13-1、14-1 第 2 點、17-1 第 4 點):前端 nginx 送的 CSP 從只回報切成真的擋。
// 這裡把設定檔裡 add_header 那一行的 $csp_* 變數照 set 的值展開,拿到瀏覽器實際收到的那一串再逐條驗。
// nginx 真的送不送得出這個標頭(含每個 location)由 deployment/nginx/test-preview-routing.sh 驗。
const conf = fs.readFileSync(path.resolve(__dirname, '../../deployment/nginx/blog.learn-or-die.com.conf'), 'utf8')

const variables = Object.fromEntries(
    [...conf.matchAll(/^\s*set \$(\w+)\s+"([^"]*)";/gm)].map(([, name, value]) => [name, value]),
)
const expand = (text) => text.replace(/\$(csp_\w+)/g, (_, name) => {
    if (!(name in variables)) throw new Error(`設定檔沒有 set $${name}`)
    return expand(variables[name])
})

const headerLines = (name) => [...conf.matchAll(new RegExp(`^\\s*add_header ${name} "([^"]*)" always;`, 'gm'))]

const policy = () => {
    const [line] = headerLines('Content-Security-Policy')
    return Object.fromEntries(
        expand(line[1]).split(';').map((part) => part.trim()).filter(Boolean)
            .map((part) => {
                const [directive, ...sources] = part.split(/\s+/)
                return [directive, sources]
            }),
    )
}

describe('前端 nginx 的 CSP 標頭', () => {
    it('送的是真的擋的 Content-Security-Policy,只回報的那個已經不在', () => {
        expect(headerLines('Content-Security-Policy')).toHaveLength(1)
        expect(conf).not.toMatch(/Content-Security-Policy-Report-Only/)
    })

    it('script-src 不放內嵌腳本,也不放字串 eval', () => {
        expect(policy()['script-src']).not.toContain("'unsafe-inline'")
        expect(policy()['script-src']).not.toContain("'unsafe-eval'")
    })

    // 只回報期間(2026-11-13 起)後端收到的違規報告裡,歸成「放行」的兩筆來源
    it('放行報告裡站上真的在用的來源:GA 送到 www.google.com、動作偵測頁的 data: 靜音音檔', () => {
        expect(policy()['connect-src']).toContain('https://www.google.com')
        expect(policy()['media-src']).toContain('data:')
    })

    it('錄音:表單裡試聽剛錄好的那一段播的是 blob: 網址,送出後的在後端主機', () => {
        expect(policy()['media-src']).toContain('blob:')
        expect(policy()['media-src']).toContain('https://blog-api.learn-or-die.com')
    })

    it('旅遊地圖的影片:播放器從不留 cookie 的 YouTube 網域載入,縮圖從 i.ytimg.com(決策 24vsz-1 第 13 點)', () => {
        expect(policy()['frame-src']).toContain('https://www.youtube-nocookie.com')
        expect(policy()['img-src']).toContain('https:')
    })

    it('違規照舊回報給後端的收集點', () => {
        expect(policy()['report-uri']).toEqual(['https://blog-api.learn-or-die.com/api/v1/csp-reports'])
        expect(policy()['report-to']).toEqual(['csp-endpoint'])
    })
})
