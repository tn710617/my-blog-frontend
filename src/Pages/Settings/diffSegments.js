const TOKEN = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]|[\p{L}\p{N}_]+|\s+|./gsu

const MAX_EDIT_DISTANCE = 2000

export function tokenize(text) {
    return text.match(TOKEN) ?? []
}

function push(segments, type, text) {
    if (!text) return
    const last = segments[segments.length - 1]
    if (last && last.type === type) {
        last.text += text
    } else {
        segments.push({type, text})
    }
}

function myers(a, b) {
    const n = a.length
    const m = b.length
    const max = n + m
    const offset = max + 1
    let v = new Int32Array(2 * max + 3)
    const trace = []

    for (let d = 0; d <= Math.min(max, MAX_EDIT_DISTANCE); d++) {
        trace.push(v.slice(offset - d, offset + d + 1))
        for (let k = -d; k <= d; k += 2) {
            let x = (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]))
                ? v[offset + k + 1]
                : v[offset + k - 1] + 1
            let y = x - k
            while (x < n && y < m && a[x] === b[y]) {
                x++
                y++
            }
            v[offset + k] = x
            if (x >= n && y >= m) {
                return backtrack(trace, a, b, d)
            }
        }
    }
    return null
}

function backtrack(trace, a, b, finalD) {
    const steps = []
    let x = a.length
    let y = b.length
    for (let d = finalD; d > 0; d--) {
        const at = (k) => trace[d][k + d]
        const k = x - y
        const prevK = (k === -d || (k !== d && at(k - 1) < at(k + 1))) ? k + 1 : k - 1
        const prevX = at(prevK)
        const prevY = prevX - prevK
        while (x > prevX && y > prevY) {
            steps.push(['equal', a[--x]])
            y--
        }
        if (x === prevX) {
            steps.push(['insert', b[--y]])
        } else {
            steps.push(['delete', a[--x]])
        }
    }
    while (x > 0 && y > 0) {
        steps.push(['equal', a[--x]])
        y--
    }
    return steps.reverse()
}

export function diffText(before, after) {
    const a = tokenize(before ?? '')
    const b = tokenize(after ?? '')

    let start = 0
    while (start < a.length && start < b.length && a[start] === b[start]) start++
    let endA = a.length
    let endB = b.length
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA--
        endB--
    }

    const segments = []
    push(segments, 'equal', a.slice(0, start).join(''))

    const middleA = a.slice(start, endA)
    const middleB = b.slice(start, endB)
    const steps = myers(middleA, middleB)
    if (steps) {
        steps.forEach(([type, token]) => push(segments, type, token))
    } else {
        push(segments, 'delete', middleA.join(''))
        push(segments, 'insert', middleB.join(''))
    }

    push(segments, 'equal', a.slice(endA).join(''))
    return groupChanges(segments)
}

function groupChanges(segments) {
    const grouped = []
    let deleted = ''
    let inserted = ''
    const flush = () => {
        push(grouped, 'delete', deleted)
        push(grouped, 'insert', inserted)
        deleted = ''
        inserted = ''
    }
    segments.forEach((segment, index) => {
        if (segment.type === 'delete') {
            deleted += segment.text
        } else if (segment.type === 'insert') {
            inserted += segment.text
        } else {
            const between = index > 0 && index < segments.length - 1
            if (between && /^\s+$/.test(segment.text)) {
                deleted += segment.text
                inserted += segment.text
            } else {
                flush()
                push(grouped, 'equal', segment.text)
            }
        }
    })
    flush()
    return grouped
}
