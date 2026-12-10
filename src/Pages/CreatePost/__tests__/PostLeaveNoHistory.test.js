import React from 'react'
import {act, fireEvent, render, screen, within} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {BrowserRouter, Route, Routes} from 'react-router'
import {vi} from 'vitest'
import en from '../../../locales/en.json'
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
    useShowPost: () => ({
        data: {
            id: 487, post_title: 'Hello', post_content: 'twelve chars', category_id: 2, is_public: true,
            locale: 'en', created_at: '2026-11-20T10:00:00Z', tags: [],
        },
    }),
}))
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea data-testid="mock-editor" value={props.value || ''}
                                  onChange={(e) => props.onChange(e.target.value)}/>,
}))

it('分頁一打開就是這一頁(沒有更早的紀錄):改了內容按上一頁、選「離開」,回到首頁', async () => {
    localStorage.clear()
    window.history.replaceState(null, '', '/edit-post?post_id=487')
    expect(window.history.length).toBe(1)
    render(
        <IntlProvider locale="en" messages={en}>
            <BrowserRouter>
                <Routes>
                    <Route path="/edit-post" element={<EditPost/>}/>
                    <Route path="/" element={<p>home page</p>}/>
                </Routes>
            </BrowserRouter>
        </IntlProvider>
    )
    fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

    act(() => window.history.back())
    const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
    fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.confirm']}))

    expect(await screen.findByText('home page')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/')
})
