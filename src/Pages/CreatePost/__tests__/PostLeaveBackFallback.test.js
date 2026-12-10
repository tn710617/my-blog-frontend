import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {BrowserRouter, Route, Routes} from 'react-router'
import {vi} from 'vitest'
import en from '../../../locales/en.json'
import {useEditPostFormStore} from '../../../stores'
import {BACK_FALLBACK_MS} from '../../../hooks/useLeaveGuard'
import EditPost from '../../EditPost'

vi.mock('../../../APIs/tags', () => ({
    conflictingTagName: () => null,
    useCreateTag: () => ({mutateAsync: vi.fn(), isPending: false}),
    useTags: () => ({isSuccess: true, data: []}),
}))
vi.mock('../../../APIs/categories', () => ({
    useCategories: () => ({isSuccess: true, data: [{id: 2, category_name: 'Coding'}]}),
}))
vi.mock('../../../APIs/posts', () => ({
    useUpdatePost: () => ({mutate: vi.fn(), isPending: false}),
    useShowPost: (id) => ({
        data: {
            id: Number(id), post_title: `Post ${id}`, post_content: 'twelve chars', category_id: 2, is_public: true,
            locale: 'en', created_at: '2026-11-20T10:00:00Z', tags: [],
        },
    }),
}))
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea data-testid="mock-editor" value={props.value || ''}
                                  onChange={(e) => props.onChange(e.target.value)}/>,
}))

const renderEditPage = () => render(
    <IntlProvider locale="en" messages={en}>
        <BrowserRouter>
            <Routes>
                <Route path="/edit-post" element={<EditPost/>}/>
                <Route path="/" element={<p>home page</p>}/>
            </Routes>
        </BrowserRouter>
    </IntlProvider>
)

const askBackAndLeave = async () => {
    act(() => window.history.back())
    const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
    fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.confirm']}))
    return dialog
}

const waitPastFallback = () => act(() => new Promise(resolve => setTimeout(resolve, BACK_FALLBACK_MS + 300)))

beforeEach(() => {
    localStorage.clear()
    useEditPostFormStore.setState({forms: {}})
})

it('分頁裡沒有更早的紀錄:按上一頁、選「離開」後又按「留下」,過了等待時間仍留在表單,之後關分頁照樣有提醒', async () => {
    window.history.replaceState(null, '', '/edit-post?post_id=487')
    expect(window.history.length).toBe(1)
    renderEditPage()
    fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

    const dialog = await askBackAndLeave()
    fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.stay']}))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitPastFallback()

    expect(window.location.pathname + window.location.search).toBe('/edit-post?post_id=487')
    expect(screen.queryByText('home page')).not.toBeInTheDocument()
    expect(screen.getByTestId('mock-editor')).toHaveValue('changed')
    const unload = new Event('beforeunload', {cancelable: true})
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)

    act(() => window.history.back())
    expect(await screen.findByRole('dialog', {name: en['post_form.leave.title']})).toBeInTheDocument()
})

it('上一頁是另一篇文章的改文章頁:選「離開」後停在那一篇,過了等待時間也不被送回首頁', async () => {
    window.history.replaceState(null, '', '/edit-post?post_id=486')
    window.history.pushState(null, '', '/edit-post?post_id=487')
    renderEditPage()
    expect(await screen.findByDisplayValue('Post 487')).toBeInTheDocument()
    fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

    await askBackAndLeave()
    await waitFor(() => expect(window.location.search).toBe('?post_id=486'))
    await waitPastFallback()

    expect(window.location.pathname + window.location.search).toBe('/edit-post?post_id=486')
    expect(screen.queryByText('home page')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', {name: en['post_form.leave.title']})).not.toBeInTheDocument()
})
