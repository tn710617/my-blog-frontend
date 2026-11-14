// 票 20(決策 19-1 第 9 點):文章頁只載公開文章用得到的程式語言上色規則,不再帶整包(約兩百多種語言、全部配色)。
//
// 清單怎麼來的(2026-11-14):讀正式站公開的文章列表 API(en 與 zh-TW 兩種語系、每一頁),
// 用與文章頁同一條 markdown 處理流程把每個程式碼區塊的 `language-*` 取出來(取法同 CodeComponent 的 /language-(\w+)/,
// secret 區塊內層也展開),再問全語言版的上色工具認不認得:認得的那些,同一種語言的不同寫法
// (js / javascript、shell / bash、ts / typescript、html)由上色工具自己的別名表對到同一份規則。
// 不認得的(例:google、npm、SQL 大寫)全語言版本來就不上色,這裡照舊。
// 清單外的語言:上色工具找不到規則時照原樣顯示文字(react-syntax-highlighter 自己接住,不報錯)。
// 文章新用到一種要上色的語言:下面加一行 import、LANGUAGES 照字母序加一列,PostBodyCode.test.js 的 LISTED 加一段範例。
//
// 除了文章用到的語言,還有幾份「替別的語言加規則」的定義(*-extras、jsdoc、phpdoc、js-templates):
// 全語言版有註冊它們,php / javascript / typescript / css 的部分片段的顏色就靠它們,拿掉會變色。
// 註冊順序照字母排,與全語言版一致:typescript 是在註冊那一刻照 javascript 的規則複製一份,
// 排到 js-extras、js-templates 前面,typescript 的部分片段就會變色(2026-11-14 把 typescript 挪到最前面,下面那支測試紅)。
// 守這兩件事的是 src/Pages/SinglePost/__tests__/PostBodyCode.test.js(快照是用全語言版產生的)。
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/prism-light'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import cssExtras from 'react-syntax-highlighter/dist/esm/languages/prism/css-extras'
import docker from 'react-syntax-highlighter/dist/esm/languages/prism/docker'
import git from 'react-syntax-highlighter/dist/esm/languages/prism/git'
import ini from 'react-syntax-highlighter/dist/esm/languages/prism/ini'
import jsExtras from 'react-syntax-highlighter/dist/esm/languages/prism/js-extras'
import jsTemplates from 'react-syntax-highlighter/dist/esm/languages/prism/js-templates'
import jsdoc from 'react-syntax-highlighter/dist/esm/languages/prism/jsdoc'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown'
import nginx from 'react-syntax-highlighter/dist/esm/languages/prism/nginx'
import php from 'react-syntax-highlighter/dist/esm/languages/prism/php'
import phpExtras from 'react-syntax-highlighter/dist/esm/languages/prism/php-extras'
import phpdoc from 'react-syntax-highlighter/dist/esm/languages/prism/phpdoc'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import toml from 'react-syntax-highlighter/dist/esm/languages/prism/toml'
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml'

// markup(html)、css、clike、javascript 由輕量版的核心自帶,不必另外註冊。
const LANGUAGES = [
    ['bash', bash],
    ['css-extras', cssExtras],
    ['docker', docker],
    ['git', git],
    ['ini', ini],
    ['js-extras', jsExtras],
    ['js-templates', jsTemplates],
    ['jsdoc', jsdoc],
    ['json', json],
    ['markdown', markdown],
    ['nginx', nginx],
    ['php', php],
    ['php-extras', phpExtras],
    ['phpdoc', phpdoc],
    ['sql', sql],
    ['toml', toml],
    ['typescript', typescript],
    ['yaml', yaml],
]

LANGUAGES.forEach(([name, language]) => SyntaxHighlighter.registerLanguage(name, language))

export default SyntaxHighlighter
