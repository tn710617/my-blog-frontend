// 頁上每個可點的東西要帶的 App 手感(手機 App 體驗標準第 4、5 條,決策 23vsz-1 第 6 點③④,票 35vsz):
// 按下有變化(active:)、滑鼠移上有回饋(hover:)、Tab 焦點看得見(focus-visible:)、點擊區至少 44px。
// jsdom 量不到尺寸,所以 44px 看 class:min-h-11 / h-11 / h-24 這類寫死的高度,或 after: 外擴的點擊區
// (after:inset-0 鋪滿一列、after:-inset-y-* 上下外擴)。回傳缺東西的那幾個,全都帶齊時是空陣列。
// 勾選框與拉桿也算可點:樣式下在它自己或包著它的 label 上都算(整個 label 是點擊區)。
const TALL_ENOUGH = [/\bmin-h-11\b/, /\bh-11\b/, /\bh-24\b/, /\bafter:inset-0\b/, /\bafter:-inset-y-/]

const describeElement = (el) => `<${el.tagName.toLowerCase()}> ${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}`

export function clickablesMissingAppFeel(root, {skip = () => false} = {}) {
    const missing = []
    root.querySelectorAll('a[href], button, input[type="checkbox"], input[type="range"]').forEach(el => {
        if (skip(el)) return
        const label = el.tagName === 'INPUT' ? el.closest('label') : null
        const className = [el, label].filter(Boolean)
            .map(node => typeof node.className === 'string' ? node.className : '').join(' ')
        const lacks = []
        if (!className.includes('active:')) lacks.push('active:')
        if (!className.includes('hover:')) lacks.push('hover:')
        if (!className.includes('focus-visible:')) lacks.push('focus-visible:')
        if (!TALL_ENOUGH.some(re => re.test(className))) lacks.push('44px')
        if (lacks.length > 0) missing.push(`${describeElement(el)} 缺 ${lacks.join(', ')}`)
    })
    return missing
}
