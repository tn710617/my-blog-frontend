import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import {usePostFormStore} from '../../../stores'
import CreatePost from '../index'

// 票 25vsz(決策 21vsz-1 第 6、7 點):寫文章的標籤欄是真的 Headless UI 多選下拉,這裡不替換任何套件 ——
// 真的打字挑一個既有標籤、真的打一個新名字當場建立,斷言送出的 tag_ids 包含兩者。
// 標籤的讀與建、文章的送出都走 MSW 假造的後端;只有文章內文的編輯器(codemirror,與標籤無關)換成 textarea。
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => (
        <textarea data-testid="mock-editor" value={props.value || ''}
                  onChange={(e) => props.onChange && props.onChange(e.target.value)}/>
    ),
}))

// jsdom 沒有 ResizeObserver,Headless UI 的下拉量尺寸時會用到;補一個什麼都不做的,只是環境,不是替換套件
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
}

let tags
let createdNames
let storedPost

beforeEach(() => {
    localStorage.clear()
    usePostFormStore.getState().clearForm()
    tags = [
        {id: 1, tag_name: 'React', is_private: false},
        {id: 2, tag_name: 'Laravel', is_private: false},
        {id: 3, tag_name: 'Docker', is_private: true},
    ]
    createdNames = []
    storedPost = null
    server.use(
        http.get('*/tags', () => HttpResponse.json({data: tags})),
        http.post('*/tags', async ({request}) => {
            const {tag_name} = await request.json()
            createdNames.push(tag_name)
            const existing = tags.find(tag => tag.tag_name.toLowerCase() === tag_name.trim().toLowerCase())
            if (existing) {
                return HttpResponse.json({message: 'dup', errors: {tag_name: ['dup']}, conflicting_tag: existing}, {status: 422})
            }
            const tag = {id: 185, tag_name: tag_name.trim(), is_private: false}
            tags = [...tags, tag]
            return HttpResponse.json({data: tag}, {status: 201})
        }),
        http.post('*/posts', async ({request}) => {
            storedPost = await request.json()
            return HttpResponse.json({data: {id: 500, ...storedPost}}, {status: 201})
        }),
    )
})

const renderCreatePost = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}, mutations: {retry: false}}})
    return render(
        <IntlProvider locale="en" messages={en}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/create-post']}>
                    <CreatePost/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const tagInput = () => screen.getByRole('combobox', {name: en['tags.field_label']})

describe('Tag field on the create-post page', () => {
    it('picks an existing tag by typing, creates a new one by typing, and submits both ids', async () => {
        const user = userEvent.setup()
        renderCreatePost()
        await screen.findByRole('combobox', {name: en['tags.field_label']})

        await user.click(tagInput())
        await user.type(tagInput(), 'lara')
        const listbox = await screen.findByRole('listbox')
        expect(within(listbox).queryByRole('option', {name: /React/})).toBeNull()
        await user.click(within(listbox).getByRole('option', {name: /Laravel/}))

        await user.type(tagInput(), 'Rust')
        await user.click(await screen.findByRole('option', {name: en['tags.create_option'].replace('{name}', 'Rust')}))

        await waitFor(() => expect(screen.getAllByTestId('selected-tag').map(chip => chip.textContent)).toEqual(['Laravel', 'Rust']))
        expect(createdNames).toEqual(['Rust'])

        fireEvent.change(screen.getByPlaceholderText(en['store_post.post_title.placeholder']), {target: {value: 'A post with tags'}})
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'body'}})
        fireEvent.click(screen.getByText(en['store_post.save_button']))

        await waitFor(() => expect(storedPost).not.toBeNull())
        expect(storedPost.tag_ids).toEqual([2, 185])
    })

    it('does not offer to create a name that already exists in another case, and removes a chosen tag', async () => {
        const user = userEvent.setup()
        renderCreatePost()
        await screen.findByRole('combobox', {name: en['tags.field_label']})

        await user.click(tagInput())
        await user.type(tagInput(), 'react')
        const listbox = await screen.findByRole('listbox')
        expect(within(listbox).queryByRole('option', {name: /Create/})).toBeNull()
        await user.click(within(listbox).getByRole('option', {name: /React/}))
        expect(screen.getAllByTestId('selected-tag').map(chip => chip.textContent)).toEqual(['React'])

        await user.click(screen.getByRole('button', {name: en['tags.remove_from_post'].replace('{name}', 'React')}))
        expect(screen.queryAllByTestId('selected-tag')).toEqual([])
        expect(usePostFormStore.getState().form.tag_ids).toEqual([])
        expect(createdNames).toEqual([])
    })

    // 票 30vsz(決策 22vsz-1 第 7 點):與標籤管理同一條比對規則;不帶篇數、不帶篩選
    it('finds a tag by letters typed in order and still offers to create a brand-new name', async () => {
        tags = tags.map(tag => ({...tag, post_count: 118}))
        const user = userEvent.setup()
        renderCreatePost()
        await screen.findByRole('combobox', {name: en['tags.field_label']})

        await user.click(tagInput())
        await user.type(tagInput(), 'lrvl')
        const listbox = await screen.findByRole('listbox')
        expect(within(listbox).getByRole('option', {name: /Laravel/})).toBeInTheDocument()
        expect(within(listbox).queryByRole('option', {name: /React/})).toBeNull()
        expect(within(listbox).getByRole('option', {name: en['tags.create_option'].replace('{name}', 'lrvl')})).toBeInTheDocument()
        expect(within(listbox).queryByText(/118/)).toBeNull()
        expect(screen.queryByText(en['settings.tags.filter.unused'])).toBeNull()

        await user.clear(tagInput())
        await user.type(tagInput(), 'Kubernetes')
        expect(await screen.findByRole('option', {name: en['tags.create_option'].replace('{name}', 'Kubernetes')})).toBeInTheDocument()
        expect(screen.queryByRole('option', {name: /^(React|Laravel|Docker)/})).toBeNull()
    })
})
