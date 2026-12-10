import React from 'react'
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes} from 'react-router'
import {http, HttpResponse} from 'msw'
import {vi} from 'vitest'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import {useEditPostFormStore} from '../../../stores'
import EditPost from '../index'

vi.mock('../../../APIs/tags', () => ({
    conflictingTagName: () => null,
    useCreateTag: () => ({mutateAsync: vi.fn(), isPending: false}),
    useTags: () => ({isSuccess: true, data: []}),
}))
vi.mock('../../../APIs/categories', () => ({
    useCategories: () => ({isSuccess: true, data: [{id: 2, category_name: 'Coding'}]}),
}))
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea aria-label="content" data-testid="mock-editor" value={props.value || ''}
                                  onChange={(e) => props.onChange(e.target.value)}/>,
}))

const POST = {
    id: 487, post_title: 'Hello', post_content: 'Body from server', category_id: 2, is_public: true,
    locale: 'en', created_at: '2026-11-20T10:00:00Z', tags: [],
}

let showRequests
let savedBody
let respondShow

beforeEach(() => {
    localStorage.clear()
    useEditPostFormStore.setState({forms: {}})
    showRequests = 0
    savedBody = null
    respondShow = () => HttpResponse.json({data: POST})
    server.use(
        http.get('*/posts/:id', async () => {
            showRequests += 1
            return respondShow()
        }),
        http.put('*/posts/:id', async ({request}) => {
            savedBody = await request.json()
            return HttpResponse.json({data: POST})
        }),
    )
})

const holdShowRequest = () => {
    let release
    const gate = new Promise((resolve) => {
        release = resolve
    })
    respondShow = async () => {
        await gate
        return HttpResponse.json({data: POST})
    }
    return () => release()
}

const renderEditPost = ({locale = 'en', messages = en} = {}) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale={locale} messages={messages}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/edit-post?post_id=487']}>
                    <Routes>
                        <Route path="/edit-post" element={<EditPost/>}/>
                        <Route path="/single-post" element={<p>single post page</p>}/>
                    </Routes>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const titleField = () => screen.getByTestId('post-title-field')
const editorArea = () => screen.getByTestId('post-form-editor')
const titleInput = () => screen.queryByLabelText(en['store_post.post_title.label'])
const noUnsavedChanges = () => expect(useEditPostFormStore.getState().forms['487']).toBeUndefined()

describe('文章讀回來之前', () => {
    it('標題與內文顯示專案既有的載入中樣子,不是空白的欄位;讀回來後顯示讀回來的值', async () => {
        const release = holdShowRequest()
        renderEditPost()

        await waitFor(() => expect(showRequests).toBe(1))
        expect(within(titleField()).getByTestId('post-form-field-placeholder')).toBeInTheDocument()
        expect(within(editorArea()).getByTestId('post-form-field-placeholder')).toBeInTheDocument()
        expect(within(editorArea()).getByText(en['edit_post.content_label'])).toBeVisible()
        expect(within(titleField()).getByRole('status')).toHaveTextContent(
            en['post_form.loading'].replace('{field}', en['store_post.post_title.label']))
        expect(titleInput()).toBeNull()
        expect(screen.queryByTestId('mock-editor')).toBeNull()

        release()

        expect(await screen.findByDisplayValue('Hello')).toBe(titleInput())
        expect(screen.getByTestId('mock-editor')).toHaveValue('Body from server')
        expect(screen.queryByTestId('post-form-field-placeholder')).toBeNull()
    })

    it('表單改不了:其餘欄位打不進字、改不了值,也不產生未存修改', async () => {
        const user = userEvent.setup()
        const release = holdShowRequest()
        renderEditPost()
        await waitFor(() => expect(showRequests).toBe(1))

        const meta = screen.getByTestId('post-form-meta')
        const featured = within(meta).getByRole('checkbox', {name: en['store_post.is_featured.label']})
        const locale = within(meta).getByRole('combobox', {name: en['store_post.locale.label']})
        expect(featured).toBeDisabled()
        expect(locale).toBeDisabled()

        const localeBefore = locale.value
        const otherLocale = localeBefore === 'en' ? 'zh-TW' : 'en'
        await user.click(featured)
        fireEvent.change(locale, {target: {value: otherLocale}})
        fireEvent.click(featured)

        expect(featured).not.toBeChecked()
        expect(locale).toHaveValue(localeBefore)
        noUnsavedChanges()
        expect(within(screen.getByTestId('post-form-actions'))
            .getByRole('button', {name: en['store_post.save_button']})).toBeDisabled()

        release()
        await screen.findByDisplayValue('Hello')
        noUnsavedChanges()
    })

    it('讀回來後打字改得到讀回來的內容,存檔送出的是讀回來的值加上這次的修改', async () => {
        const user = userEvent.setup()
        const release = holdShowRequest()
        renderEditPost()
        await waitFor(() => expect(showRequests).toBe(1))
        release()

        const title = await screen.findByDisplayValue('Hello')
        await user.type(title, ' world')
        await user.type(screen.getByTestId('mock-editor'), '!')

        await user.click(within(screen.getByTestId('post-form-actions'))
            .getByRole('button', {name: en['store_post.save_button']}))

        await waitFor(() => expect(savedBody).not.toBeNull())
        expect(savedBody.post_title).toBe('Hello world')
        expect(savedBody.post_content).toBe('Body from server!')
    })
})

describe('讀不到文章', () => {
    it('說出讀不到、有重試鈕、表單改不了;按重試再讀一次,成功後顯示文章', async () => {
        const user = userEvent.setup()
        respondShow = () => HttpResponse.json({message: 'Server Error'}, {status: 500})
        renderEditPost()

        const alert = await screen.findByRole('alert')
        expect(alert).toHaveTextContent(en['edit_post.load_failed'])
        expect(titleInput()).toBeNull()
        expect(screen.queryByTestId('mock-editor')).toBeNull()
        expect(within(editorArea()).getByText(en['edit_post.content_label'])).toBeVisible()
        expect(within(screen.getByTestId('post-form-meta'))
            .getByRole('checkbox', {name: en['store_post.is_featured.label']})).toBeDisabled()
        expect(showRequests).toBe(1)

        respondShow = () => HttpResponse.json({data: POST})
        await user.click(screen.getByRole('button', {name: en['post_form.retry']}))

        expect(await screen.findByDisplayValue('Hello')).toBe(titleInput())
        expect(showRequests).toBe(2)
        expect(screen.getByTestId('mock-editor')).toHaveValue('Body from server')
        expect(screen.queryByRole('alert')).toBeNull()
    })

    it('重試送出、還沒回來時顯示載入中,不停在讀不到的訊息', async () => {
        const user = userEvent.setup()
        respondShow = () => HttpResponse.json({message: 'Server Error'}, {status: 500})
        renderEditPost()
        await screen.findByRole('alert')

        const release = holdShowRequest()
        await user.click(screen.getByRole('button', {name: en['post_form.retry']}))

        await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
        expect(within(titleField()).getByTestId('post-form-field-placeholder')).toBeInTheDocument()
        release()
        await screen.findByDisplayValue('Hello')
    })

    it('中文介面的訊息', async () => {
        respondShow = () => HttpResponse.json({message: 'Server Error'}, {status: 500})
        renderEditPost({locale: 'zh-TW', messages: zhTW})

        expect(await screen.findByRole('alert')).toHaveTextContent(zhTW['edit_post.load_failed'])
        expect(screen.getByRole('button', {name: zhTW['post_form.retry']})).toBeInTheDocument()
    })
})
