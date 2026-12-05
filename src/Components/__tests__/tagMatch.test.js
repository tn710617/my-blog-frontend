import {matchTags} from '../tagMatch'
import tagManagementSource from '../../Pages/Settings/TagManagement.jsx?raw'
import tagMultiSelectSource from '../TagMultiSelect.jsx?raw'

// 票 30vsz(決策 22vsz-1 第 3、5、7 點):標籤管理與寫文章的標籤欄共用的比對規則。
const tag = (id, tag_name) => ({id, tag_name, is_private: false})
const names = (list) => list.map(t => t.tag_name)

const tags = [
    tag(1, 'React'),
    tag(2, 'Laravel'),
    tag(3, 'Docker'),
    tag(4, 'Learn Ruby And Vue'), // l-a-r-a 跳著比中,不連續
    tag(5, 'Laravel 週報'),
]

describe('matchTags (shared by tag management and the tag field)', () => {
    it('matches letters typed in order even when they skip, ignoring case', () => {
        expect(names(matchTags(tags, 'lrvl'))).toEqual(['Laravel', 'Laravel 週報'])
        expect(names(matchTags(tags, 'LRVL'))).toEqual(['Laravel', 'Laravel 週報'])
        expect(names(matchTags(tags, '週報'))).toEqual(['Laravel 週報'])
    })

    it('puts names that contain the typed text in one run before names that only match by skipping', () => {
        expect(names(matchTags(tags, 'lara'))).toEqual(['Laravel', 'Laravel 週報', 'Learn Ruby And Vue'])
    })

    it('does not tolerate typos', () => {
        expect(matchTags(tags, 'laravle')).toEqual([])
        expect(matchTags(tags, 'xyz')).toEqual([])
    })

    it('sorts by name when nothing is typed, and ignores surrounding spaces', () => {
        expect(names(matchTags(tags, ''))).toEqual(['Docker', 'Laravel', 'Laravel 週報', 'Learn Ruby And Vue', 'React'])
        expect(names(matchTags(tags, '   '))).toEqual(names(matchTags(tags, '')))
        expect(names(matchTags(tags, '  lrvl '))).toEqual(['Laravel', 'Laravel 週報'])
    })

    it('does not change the list it was given', () => {
        const given = [tag(1, 'b'), tag(2, 'a')]
        matchTags(given, '')
        expect(names(given)).toEqual(['b', 'a'])
    })

    it('is the one matcher both tag management and the tag field use', () => {
        for (const source of [tagManagementSource, tagMultiSelectSource]) {
            expect(source).toMatch(/import\s*\{[^}]*\bmatchTags\b[^}]*\}\s*from\s*["'][./]*\/?(Components\/)?tagMatch["']/)
            expect(source).not.toMatch(/\.includes\(/)
        }
    })
})
