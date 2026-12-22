import {diffText, tokenize} from '../diffSegments'

const join = (segments, types) => segments.filter(s => types.includes(s.type)).map(s => s.text).join('')

describe('diffText', () => {
    it('rebuilds the original from equal + delete and the revision from equal + insert', () => {
        const before = 'The quick brown fox jumps over the lazy dog.'
        const after = 'The quick red fox leaps over the lazy dog!'
        const segments = diffText(before, after)

        expect(join(segments, ['equal', 'delete'])).toBe(before)
        expect(join(segments, ['equal', 'insert'])).toBe(after)
        expect(segments).toContainEqual({type: 'delete', text: 'brown'})
        expect(segments).toContainEqual({type: 'insert', text: 'red'})
    })

    it('compares Chinese one character at a time', () => {
        const segments = diffText('今天天氣很好', '今天天氣不好')

        expect(segments).toEqual([
            {type: 'equal', text: '今天天氣'},
            {type: 'delete', text: '很'},
            {type: 'insert', text: '不'},
            {type: 'equal', text: '好'},
        ])
    })

    it('keeps a rewritten phrase as one deleted run and one inserted run instead of alternating word by word', () => {
        const segments = diffText('We retry forever until it works.', 'We retry with exponential backoff, at most five times.')

        expect(segments).toEqual([
            {type: 'equal', text: 'We retry '},
            {type: 'delete', text: 'forever until it works'},
            {type: 'insert', text: 'with exponential backoff, at most five times'},
            {type: 'equal', text: '.'},
        ])
    })

    it('handles identical, empty and fully replaced texts', () => {
        expect(diffText('same', 'same')).toEqual([{type: 'equal', text: 'same'}])
        expect(diffText('', 'new')).toEqual([{type: 'insert', text: 'new'}])
        expect(diffText('old', '')).toEqual([{type: 'delete', text: 'old'}])
    })

    it('stays correct on a long article with a paragraph added in the middle', () => {
        const paragraph = (n) => `Paragraph ${n} talks about queues and retries in some detail.\n\n`
        const before = Array.from({length: 300}, (_, i) => paragraph(i)).join('')
        const after = before.replace(paragraph(150), paragraph(150) + 'A brand new highlight paragraph.\n\n')
        const segments = diffText(before, after)

        expect(join(segments, ['equal', 'delete'])).toBe(before)
        expect(join(segments, ['equal', 'insert'])).toBe(after)
        expect(segments.filter(s => s.type === 'delete')).toEqual([])
    })
})

describe('diffText on a full rewrite', () => {
    it('falls back to delete-all + insert-all and still rebuilds both sides', () => {
        const before = Array.from({length: 3000}, (_, i) => `a${i}`).join(' ')
        const after = Array.from({length: 3000}, (_, i) => `b${i}`).join(' ')
        const segments = diffText(before, after)

        expect(join(segments, ['equal', 'delete'])).toBe(before)
        expect(join(segments, ['equal', 'insert'])).toBe(after)
    })
})

describe('tokenize', () => {
    it('keeps words whole and splits CJK characters', () => {
        expect(tokenize('Laravel 佇列 queue!')).toEqual(['Laravel', ' ', '佇', '列', ' ', 'queue', '!'])
    })
})
