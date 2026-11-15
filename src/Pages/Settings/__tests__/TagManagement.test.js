import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import TagManagement from '../TagManagement'

// 票 25vsz(決策 21vsz-1 第 2、3、5、6 點):設定頁的「標籤管理」—— 新增、改名、切換私人、刪除;
// 刪除前顯示掛了幾篇並要確認;同名被擋時說出撞到哪一個。後端用 MSW 假造,行為照後端 CLAUDE.md〈Tags〉。
let tags
let requests

const sameName = (name) => tags.find(tag => tag.tag_name.trim().toLowerCase() === name.trim().toLowerCase())
const conflict = (tag) => HttpResponse.json({
    message: 'dup', errors: {tag_name: ['dup']}, conflicting_tag: {id: tag.id, tag_name: tag.tag_name},
}, {status: 422})

beforeEach(() => {
    tags = [
        {id: 1, tag_name: 'React', is_private: false},
        {id: 2, tag_name: 'Laravel', is_private: false},
    ]
    requests = []
    server.use(
        http.get('*/tags', () => HttpResponse.json({data: tags})),
        http.post('*/tags', async ({request}) => {
            const {tag_name} = await request.json()
            requests.push(['POST', tag_name])
            const existing = sameName(tag_name)
            if (existing) return conflict(existing)
            const tag = {id: 185, tag_name: tag_name.trim(), is_private: false}
            tags = [...tags, tag]
            return HttpResponse.json({data: tag}, {status: 201})
        }),
        http.patch('*/tags/:id', async ({params, request}) => {
            const id = Number(params.id)
            const changes = await request.json()
            requests.push(['PATCH', id, changes])
            if (changes.tag_name !== undefined) {
                const existing = sameName(changes.tag_name)
                if (existing && existing.id !== id) return conflict(existing)
            }
            tags = tags.map(tag => tag.id === id ? {...tag, ...changes} : tag)
            return HttpResponse.json({data: tags.find(tag => tag.id === id)})
        }),
        http.get('*/tags/:id/post-count', ({params}) => HttpResponse.json({data: {post_count: Number(params.id) === 2 ? 2 : 0}})),
        http.delete('*/tags/:id', ({params}) => {
            requests.push(['DELETE', Number(params.id)])
            tags = tags.filter(tag => tag.id !== Number(params.id))
            return new HttpResponse(null, {status: 204})
        }),
    )
})

const renderSection = (locale = 'en') => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale={locale} messages={locale === 'en' ? en : zhTW}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/settings']}>
                    <TagManagement/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const section = () => screen.getByRole('region', {name: en['settings.tags.title']})

describe('Tag management (settings page)', () => {
    it('lists every tag and adds a new one', async () => {
        renderSection()
        expect(await within(section()).findByText('React')).toBeInTheDocument()

        fireEvent.change(screen.getByLabelText(en['settings.tags.name_label']), {target: {value: '  Rust  '}})
        fireEvent.click(screen.getByRole('button', {name: en['settings.tags.create_button']}))

        expect(await within(section()).findByText('Rust')).toBeInTheDocument()
        expect(requests).toContainEqual(['POST', 'Rust'])
    })

    it('renames a tag', async () => {
        renderSection()
        fireEvent.click(await screen.findByRole('button', {name: 'Rename "Laravel"'}))
        const input = screen.getByLabelText('Rename "Laravel"', {selector: 'input'})
        fireEvent.change(input, {target: {value: 'Laravel 12'}})
        fireEvent.click(screen.getByRole('button', {name: en['settings.tags.save_button']}))

        expect(await within(section()).findByText('Laravel 12')).toBeInTheDocument()
        expect(requests).toContainEqual(['PATCH', 2, {tag_name: 'Laravel 12'}])
    })

    it('toggles a tag private and back', async () => {
        renderSection()
        fireEvent.click(await screen.findByRole('button', {name: 'Make "React" private'}))

        const makePublic = await screen.findByRole('button', {name: 'Make "React" public'})
        expect(within(section()).getByText(en['settings.tags.private_badge'])).toBeInTheDocument()
        expect(requests).toContainEqual(['PATCH', 1, {is_private: true}])

        fireEvent.click(makePublic)
        await screen.findByRole('button', {name: 'Make "React" private'})
        expect(requests).toContainEqual(['PATCH', 1, {is_private: false}])
    })

    it('shows how many posts use a tag before deleting it, and deletes only after confirming', async () => {
        renderSection()
        fireEvent.click(await screen.findByRole('button', {name: 'Delete "Laravel"'}))

        const dialog = await screen.findByRole('dialog')
        expect(await within(dialog).findByText(/2 posts \(drafts included\) use this tag/)).toBeInTheDocument()
        expect(requests.filter(([method]) => method === 'DELETE')).toEqual([])

        fireEvent.click(within(dialog).getByRole('button', {name: en['settings.tags.delete_button']}))

        await waitFor(() => expect(requests).toContainEqual(['DELETE', 2]))
        await waitFor(() => expect(within(section()).queryByText('Laravel')).toBeNull())
    })

    it('says which tag a duplicate name collides with, when adding and when renaming', async () => {
        renderSection()
        await within(section()).findByText('React')

        fireEvent.change(screen.getByLabelText(en['settings.tags.name_label']), {target: {value: ' react '}})
        fireEvent.click(screen.getByRole('button', {name: en['settings.tags.create_button']}))
        expect(await screen.findByRole('alert')).toHaveTextContent('A tag with the same name already exists: "React"')

        fireEvent.click(screen.getByRole('button', {name: 'Rename "Laravel"'}))
        fireEvent.change(screen.getByLabelText('Rename "Laravel"', {selector: 'input'}), {target: {value: 'REACT'}})
        fireEvent.click(screen.getByRole('button', {name: en['settings.tags.save_button']}))
        await waitFor(() => expect(screen.getAllByRole('alert').map(a => a.textContent))
            .toContain('A tag with the same name already exists: "React"'))
        expect(tags.find(tag => tag.id === 2).tag_name).toBe('Laravel')
    })

    it('zh-TW: the duplicate message names the colliding tag', async () => {
        renderSection('zh-TW')
        await screen.findByText('React')

        fireEvent.change(screen.getByLabelText(zhTW['settings.tags.name_label']), {target: {value: 'REACT'}})
        fireEvent.click(screen.getByRole('button', {name: zhTW['settings.tags.create_button']}))

        expect(await screen.findByRole('alert')).toHaveTextContent('已經有同名的標籤:「React」')
    })
})
