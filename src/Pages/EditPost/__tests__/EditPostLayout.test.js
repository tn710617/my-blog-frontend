import React from 'react'
import {render, screen, within} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {vi} from 'vitest'
import en from '../../../locales/en.json'
import EditPost from '../index'

// 票 36vsz:改文章頁用寫文章那一份版面(PostFormLayout),存檔只有一顆、在貼底的按鈕列;
// 字數照讀回來的文章內容算。
vi.mock('../../../APIs/tags', () => ({
    conflictingTagName: () => null,
    useCreateTag: () => ({mutateAsync: vi.fn(), isPending: false}),
    useTags: () => ({data: []}),
}))
vi.mock('../../../APIs/categories', () => ({
    useCategories: () => ({isSuccess: true, data: [{id: 2, category_name: 'Coding'}]}),
}))
vi.mock('../../../APIs/posts', () => ({
    useShowPost: () => ({
        data: {
            id: 487, post_title: 'Hello', post_content: 'twelve chars', category_id: 2, is_public: true,
            locale: 'en', created_at: '2026-11-20T10:00:00Z', tags: [],
        },
    }),
    useUpdatePost: () => ({mutateAsync: vi.fn(), isPending: false}),
}))
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea data-testid="mock-editor" value={props.value || ''} onChange={(e) => props.onChange(e.target.value)}/>,
}))

beforeEach(() => localStorage.clear())

it('改文章頁:存檔只有一顆、在貼底的按鈕列,字數照讀回來的內文算', () => {
    render(
        <IntlProvider locale="en" messages={en}>
            <MemoryRouter initialEntries={['/edit-post?post_id=487']}>
                <EditPost/>
            </MemoryRouter>
        </IntlProvider>
    )

    const bar = screen.getByTestId('post-form-actions')
    expect(screen.getAllByRole('button', {name: en['store_post.save_button']})).toHaveLength(1)
    expect(within(bar).getByRole('button', {name: en['store_post.save_button']})).toBeInTheDocument()
    expect(within(bar).getByText('12 / 30000')).toBeInTheDocument()
})
