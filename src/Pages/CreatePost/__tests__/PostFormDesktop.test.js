import React from 'react'
import {fireEvent, render, screen, within} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {vi} from 'vitest'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import CreatePost from '../index'
import PostFormLayout from '../../../Components/PostFormLayout'
import {PostFormFieldGroup} from '../../../Components/PostFormField'
import TagMultiSelect from '../../../Components/TagMultiSelect'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

// 決策 26vsz-1 第 3 點:電腦寬右欄每一格有欄名、存檔列不貼在畫面上、不蓋欄位與內文。
vi.mock('../../../APIs/tags', () => ({
    conflictingTagName: () => null,
    useCreateTag: () => ({mutateAsync: vi.fn(), isPending: false}),
    useTags: () => ({data: [{id: 1, tag_name: 'react'}]}),
}))
vi.mock('../../../APIs/categories', () => ({
    useCategories: () => ({isSuccess: true, data: [{id: 1, category_name: 'All'}, {id: 2, category_name: 'Coding'}]}),
}))
vi.mock('../../../APIs/posts', () => ({
    useStorePost: () => ({mutate: vi.fn(), isPending: false}),
}))
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea data-testid="mock-editor" value={props.value || ''} onChange={(e) => props.onChange(e.target.value)}/>,
}))

beforeEach(() => localStorage.clear())
afterEach(() => resetViewport())

const renderCreatePost = (locale, messages) => render(
    <IntlProvider locale={locale} messages={messages}>
        <MemoryRouter initialEntries={['/create-post']}>
            <CreatePost/>
        </MemoryRouter>
    </IntlProvider>
)

describe.each([['mobile'], ['desktop']])('寫文章頁的欄名(%s)', (viewport) => {
    it.each([['en', en], ['zh-TW', zhTW]])('%s:每一格都用欄名找得到,欄名看得到', (locale, messages) => {
        mockViewport(viewport)
        renderCreatePost(locale, messages)
        const meta = screen.getByTestId('post-form-meta')
        const byName = (key) => within(meta).getByRole('combobox', {name: messages[key]})

        const title = screen.getByLabelText(messages['store_post.post_title.label'])
        expect(title).toHaveAttribute('placeholder', messages['store_post.post_title.placeholder'])
        expect(screen.getByText(messages['store_post.post_title.label'])).toBeVisible()

        expect(byName('store_post.category.label')).toHaveValue('2')
        expect(byName('store_post.should_publish_medium.label')).toBeInTheDocument()
        expect(byName('store_post.is_preview_displayed.label')).toBeInTheDocument()
        expect(byName('store_post.status.label')).toBeInTheDocument()
        expect(byName('tags.field_label')).toBeInTheDocument()
        expect(within(meta).getByRole('checkbox', {name: messages['store_post.is_featured.label']})).toBeInTheDocument()
        expect(byName('store_post.locale.label')).toBeInTheDocument()
        expect(within(meta).getByLabelText(messages['store_post.created_at.label'])).toHaveAttribute('type', 'datetime-local')

        for (const key of ['store_post.category.label', 'store_post.should_publish_medium.label',
            'store_post.is_preview_displayed.label', 'store_post.status.label', 'tags.field_label',
            'store_post.is_featured.label', 'store_post.locale.label', 'store_post.created_at.label']) {
            expect(within(meta).getByText(messages[key])).toBeVisible()
        }
    })
})

const renderLayout = () => render(
    <IntlProvider locale="en" messages={en}>
        <PostFormLayout
            heading="Write an Article"
            titleField={<input placeholder="Post Title"/>}
            metaFields={<select aria-label="category"/>}
            editor={<textarea data-testid="editor"/>}
            contentLength={12}
            canSave
            canReset
            onSave={vi.fn()}
            onReset={vi.fn()}
        />
    </IntlProvider>
)

describe('PostFormLayout 電腦寬', () => {
    it('存檔列在右欄最上面、跟著頁面捲,不貼在畫面上(不會蓋到欄位或內文)', () => {
        mockViewport('desktop')
        renderLayout()
        const bar = screen.getByTestId('post-form-actions')
        const aside = screen.getByTestId('post-form-aside')
        const meta = screen.getByTestId('post-form-meta')

        expect(aside).toContainElement(bar)
        expect(aside).toContainElement(meta)
        expect(bar.compareDocumentPosition(meta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(bar.className).not.toMatch(/\b(sticky|fixed)\b/)
        expect(aside).not.toContainElement(screen.getByTestId('editor'))
        expect(screen.getAllByText('12 / 30000')).toHaveLength(1)
    })

    it('手機寬仍是貼底的存檔列(決策 23vsz-1 第 3 點)', () => {
        mockViewport('mobile')
        renderLayout()
        const bar = screen.getByTestId('post-form-actions')
        expect(bar.className).toMatch(/\bsticky\b/)
        expect(screen.queryByTestId('post-form-aside')).not.toBeInTheDocument()
        expect(within(bar).getByText('12 / 30000')).toBeInTheDocument()
    })
})

it('標籤那一格點欄名不會按到欄位裡的移除鈕', () => {
    const onRemove = vi.fn()
    render(
        <PostFormFieldGroup label="Tags">
            <button type="button" onClick={onRemove}>remove react</button>
            <input aria-label="Tags"/>
        </PostFormFieldGroup>
    )
    fireEvent.click(screen.getByText('Tags'))
    expect(onRemove).not.toHaveBeenCalled()
})

it('沒有空格的長標籤名在膠囊裡斷行,不撐出 20rem 的右欄,全名照樣看得到', () => {
    const longName = 'averyveryverylongtagnamewithoutanyspacesatallthatkeepsgoing'
    render(
        <IntlProvider locale="en" messages={en}>
            <TagMultiSelect tags={[{id: 9, tag_name: longName}]} selectedTagIds={[9]} onChange={vi.fn()}/>
        </IntlProvider>
    )
    const chip = screen.getByTestId('selected-tag')
    expect(chip).toHaveClass('max-w-full')
    const name = within(chip).getByText(longName)
    expect(name).toHaveClass('min-w-0', 'break-all')
})
