// 找標籤的比對規則(決策 22vsz-1 第 3、5、7 點):後台「標籤管理」與寫文章 / 改文章的標籤欄共用這一份。
// 規則與排序由 __tests__/tagMatch.test.js 守。

const byName = new Intl.Collator(undefined, {sensitivity: 'base', numeric: true})

const lower = (text) => (text ?? '').toLocaleLowerCase()

// 打的字照順序出現在名字裡就算中(中間可以跳過別的字)
const isSubsequence = (query, name) => {
    const nameChars = Array.from(name)
    let at = 0
    for (const char of Array.from(query)) {
        at = nameChars.indexOf(char, at)
        if (at === -1) return false
        at += 1
    }
    return true
}

/**
 * 依 query 篩出並排好標籤,不改動傳進來的陣列。
 * 沒打字:全部照名字排。打了字:不分大小寫、只比對 tag_name,
 * 連在一起比中的排前面、跳著比中的排後面,同一級照名字排;不容錯字。
 */
export function matchTags(tags, query) {
    const typed = lower((query ?? '').trim())
    const sortByName = (a, b) => byName.compare(a.tag_name ?? '', b.tag_name ?? '')
    const list = [...(tags ?? [])]
    if (typed === '') return list.sort(sortByName)

    const contiguous = []
    const skipping = []
    for (const tag of list) {
        const name = lower(tag.tag_name)
        if (name.indexOf(typed) !== -1) contiguous.push(tag)
        else if (isSubsequence(typed, name)) skipping.push(tag)
    }
    return [...contiguous.sort(sortByName), ...skipping.sort(sortByName)]
}
