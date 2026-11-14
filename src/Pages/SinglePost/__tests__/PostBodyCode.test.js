// 票 20(決策 19-1 第 9 點):文章頁的程式碼上色只載公開文章用得到的語言,讀者看到的程式碼與瘦身前一樣。
// 每一種語言的上色結果存成快照;快照是在換掉全語言版之前、用全語言版產生的,
// 所以這裡綠 = 換成只載清單之後,同一段程式碼渲染出來的標記與顏色逐字沒變。
// 清單與數法見 src/Pages/SinglePost/syntaxHighlighter.js 檔頭。
import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import {render} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import en from '../../../locales/en.json'
import PostBody from '../PostBody'

const renderBody = (content) => render(
    <IntlProvider locale="en" messages={en}>
        <MemoryRouter>
            <PostBody content={content}/>
        </MemoryRouter>
    </IntlProvider>
)

const fenced = (language, code) => '```' + language + '\n' + code + '\n```'

// 公開文章裡程式碼區塊標的語言(照文章裡的寫法,含同一語言的不同寫法),每種一段會被上色的範例。
const LISTED = {
    php: '<?php\n$this->name = "a";',
    bash: 'echo "hi" | grep h',
    shell: 'echo "hi"',
    typescript: 'const a: number = 1',
    ts: 'let b: string = "x"',
    javascript: 'const a = 1',
    js: 'console.log(1)',
    yaml: 'key: value',
    html: '<div class="a">x</div>',
    nginx: 'server { listen 80; }',
    json: '{"a": 1}',
    sql: 'SELECT * FROM posts;',
    git: '$ git status\n+added line',
    docker: 'FROM node:22\nRUN yarn',
    markdown: '# Title\n**bold**',
    ini: '[section]\nkey=value',
    toml: '[tool]\nname = "x"',
    css: 'a { color: red; }',
}

// 全語言版註冊了一些「替別的語言加規則」的定義(文件註解、樣板字串內嵌 HTML、色碼⋯),
// 拿掉它們,上面那幾種語言的某些片段會變色。這幾段專門守它們。
const EXTRAS = {
    'php doc comment': ['php', '<?php\n/**\n * @param string $a\n */'],
    'javascript doc comment': ['javascript', '/** @param {string} a */'],
    'typescript doc comment': ['typescript', '/** @param {string} a */\nconst a: number = 1'],
    'javascript template with html': ['javascript', 'const h = html`<div class="a"></div>`'],
    'css hex colour': ['css', 'a { color: #fff; }'],
}

const codeHtml = (container) => container.querySelector('pre code').innerHTML

describe('post body code highlighting keeps the languages published posts use (票 20)', () => {
    it.each(Object.entries(LISTED))('colours %s', (language, code) => {
        const {container} = renderBody(fenced(language, code))
        expect(container.querySelectorAll('pre code span.token').length).toBeGreaterThan(0)
        expect(codeHtml(container)).toMatchSnapshot()
    })

    it.each(Object.entries(EXTRAS))('colours %s the same way', (_, [language, code]) => {
        const {container} = renderBody(fenced(language, code))
        expect(codeHtml(container)).toMatchSnapshot()
    })

    // 清單外的語言:照樣顯示內容、不上色、不報錯。
    // google 是公開文章裡真的出現過、全語言版也不認得的標法;SQL(大寫)全語言版同樣不認得,維持不上色。
    it.each(['google', 'SQL', 'cobol'])('shows %s code as plain text', (language) => {
        const code = 'gcloud run deploy --region asia-east1 && echo "<done>"'
        const {container} = renderBody(fenced(language, code))
        expect(container.querySelector('pre code').textContent).toBe(code)
        expect(container.querySelectorAll('pre code span.token').length).toBe(0)
    })
})

// 文章頁那一包變小,靠的是只 import 輕量版與個別語言;任何一處改回 import 整包,
// 全部語言(或全部配色)就又被打包進來。這條沿 src 底下的原始碼(測試檔除外)找上色工具相關套件的 import。
describe('syntax highlighter imports stay on the light build (票 20)', () => {
    const SRC = path.resolve(process.cwd(), 'src')
    const ALLOWED = [
        /^react-syntax-highlighter\/dist\/esm\/prism-light$/,
        /^react-syntax-highlighter\/dist\/esm\/languages\/prism\/[a-z-]+$/,
        /^react-syntax-highlighter\/dist\/esm\/styles\/prism\/[a-z0-9-]+$/,
    ]
    const IMPORT = /\b(?:import|export)\b[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]/g

    const files = []
    const walk = (dir) => fs.readdirSync(dir, {withFileTypes: true}).forEach((entry) => {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(jsx?|tsx?)$/.test(entry.name) && !/\.test\.(jsx?|tsx?)$/.test(entry.name)) files.push(full)
    })
    walk(SRC)

    const hits = files.flatMap((file) => [...fs.readFileSync(file, 'utf8').matchAll(IMPORT)]
        .map((m) => m[1] || m[2])
        .filter((specifier) => /^(react-syntax-highlighter|refractor|prismjs)(\/|$)/.test(specifier))
        .map((specifier) => ({file: path.relative(SRC, file), specifier})))

    it('finds the highlighter import at all', () => {
        // 一筆都找不到,代表這道檢查自己壞了(例如 import 寫法變了),不是代表沒問題
        expect(hits.length).toBeGreaterThan(0)
    })

    it('imports only prism-light, single languages and single styles', () => {
        const bad = hits.filter(({specifier}) => !ALLOWED.some((re) => re.test(specifier)))
        expect(bad.map(({file, specifier}) => `${file} imports ${specifier}`)).toEqual([])
    })
})
