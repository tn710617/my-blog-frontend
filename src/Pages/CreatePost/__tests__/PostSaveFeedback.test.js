import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {IntlProvider} from 'react-intl'
import {BrowserRouter, Link, MemoryRouter, Route, Routes} from 'react-router'
import {vi} from 'vitest'
import toast from 'react-hot-toast'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'
import CreatePost from '../index'
import EditPost from '../../EditPost'
import {useAuthStore, useEditPostFormStore, usePostFormStore} from '../../../stores'
import MePanel from '../../../Components/Nav/MePanel'
import SearchResult from '../../../Components/Nav/SearchResult'
import Nav from '../../../Components/Nav'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'

const queries = vi.hoisted(() => ({
    categories: {isSuccess: true, data: [{id: 1, category_name: 'All'}, {id: 2, category_name: 'Coding'}]},
    tags: {isSuccess: true, data: [{id: 1, tag_name: 'react'}]},
}))
const save = vi.hoisted(() => ({mutate: vi.fn(), isPending: false}))
const logout = vi.hoisted(() => ({mutateAsync: null, isPending: false}))

vi.mock('../../../APIs/tags', () => ({
    conflictingTagName: () => null,
    useCreateTag: () => ({mutateAsync: vi.fn(), isPending: false}),
    useTags: () => queries.tags,
}))
vi.mock('../../../APIs/categories', () => ({
    useCategories: () => queries.categories,
}))
vi.mock('../../../APIs/posts', () => ({
    useStorePost: () => save,
    useUpdatePost: () => save,
    useDrafts: () => ({isSuccess: true, data: []}),
    useRevisionsTotal: () => 0,
    useShowPost: () => ({
        data: {
            id: 487, post_title: 'Hello', post_content: 'twelve chars', category_id: 2, is_public: true,
            locale: 'en', created_at: '2026-11-20T10:00:00Z', tags: [{id: 1, tag_name: 'react'}],
        },
    }),
}))
vi.mock('../../../APIs/auth', () => ({
    useLogout: () => logout,
}))
vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea aria-label="content" data-testid="mock-editor" value={props.value || ''}
                                  onChange={(e) => props.onChange(e.target.value)}/>,
}))

const SUCCESS_CATEGORIES = queries.categories
const SUCCESS_TAGS = queries.tags

beforeEach(() => {
    localStorage.clear()
    usePostFormStore.getState().clearForm()
    useEditPostFormStore.setState({forms: {}})
    save.mutate = vi.fn()
    save.isPending = false
    queries.categories = SUCCESS_CATEGORIES
    queries.tags = SUCCESS_TAGS
    window.history.replaceState(null, '', '/')
})
afterEach(() => {
    resetViewport()
    vi.restoreAllMocks()
})

const PAGES = {
    create: {path: '/create-post', element: <CreatePost/>},
    edit: {path: '/edit-post?post_id=487', element: <EditPost/>},
}

const pageTree = (page, {locale = 'en', messages = en} = {}) => (
    <IntlProvider locale={locale} messages={messages}>
        <MemoryRouter initialEntries={[PAGES[page].path]}>
            <Routes>
                <Route path="/create-post" element={<><Link to="/about">to about</Link>{PAGES.create.element}</>}/>
                <Route path="/edit-post" element={<><Link to="/about">to about</Link>{PAGES.edit.element}</>}/>
                <Route path="/about" element={<p>about page</p>}/>
                <Route path="/" element={<p>home page</p>}/>
                <Route path="/single-post" element={<p>single post page</p>}/>
            </Routes>
        </MemoryRouter>
    </IntlProvider>
)
const renderPage = (page, options) => render(pageTree(page, options))

const titleInput = (messages = en) => screen.getByLabelText(messages['store_post.post_title.label'])
const saveButton = (messages = en) => within(screen.getByTestId('post-form-actions'))
    .getByRole('button', {name: messages['store_post.save_button']})

const makeSavable = () => {
    fireEvent.change(titleInput(), {target: {value: 'My Post'}})
    fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'Body text'}})
}

const failWith = (error) => {
    save.mutate = vi.fn((data, options) => options?.onError?.(error))
}

const NETWORK_ERROR = {message: 'Network Error', code: 'ERR_NETWORK'}
const SERVER_ERROR = {response: {status: 500, data: {message: 'Server Error'}}}
const AUTH_ERROR = {response: {status: 401, data: {message: 'Unauthenticated.'}}}

describe.each([['mobile'], ['desktop']])('存檔失敗要說出來(%s)', (viewport) => {
    describe.each([['create'], ['edit']])('%s', (page) => {
        it.each([
            ['網路斷線', NETWORK_ERROR, 'post_form.save_failed.network'],
            ['伺服器錯誤', SERVER_ERROR, 'post_form.save_failed.server'],
            ['登入過期', AUTH_ERROR, 'post_form.save_failed.auth'],
        ])('%s:畫面上看得到沒存成功、存檔鈕可再按、再按會再送一次', (_, error, messageId) => {
            mockViewport(viewport)
            const toastError = vi.spyOn(toast, 'error')
            failWith(error)
            renderPage(page)
            makeSavable()

            fireEvent.click(saveButton())

            const alert = within(screen.getByTestId('post-form-actions')).getByRole('alert')
            expect(alert).toHaveTextContent(en[messageId])
            expect(saveButton()).toBeEnabled()

            fireEvent.click(saveButton())
            expect(save.mutate).toHaveBeenCalledTimes(2)
            if (error === AUTH_ERROR) {
                expect(toastError).toHaveBeenCalledWith(en[messageId], expect.anything())
            }
            expect(titleInput()).toHaveValue('My Post')
            expect(screen.getByTestId('mock-editor')).toHaveValue('Body text')
        })
    })
})

it('再按存檔時先收起上一次的失敗訊息,成功就不留著', () => {
    failWith(SERVER_ERROR)
    renderPage('edit')
    makeSavable()
    fireEvent.click(saveButton())
    expect(screen.getByRole('alert')).toBeInTheDocument()

    save.mutate = vi.fn()
    fireEvent.click(saveButton())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it.each([['en', en], ['zh-TW', zhTW]])('%s:三種失敗訊息、標題錯誤、載入中與離開確認的字都有翻譯', (_, messages) => {
    for (const key of [
        'post_form.save_failed.network', 'post_form.save_failed.server', 'post_form.save_failed.auth',
        'post_form.title_error.taken', 'post_form.title_error.required',
        'post_form.loading', 'post_form.load_failed.categories', 'post_form.load_failed.tags', 'post_form.retry',
        'post_form.leave.title', 'post_form.leave.body', 'post_form.leave.confirm', 'post_form.leave.stay',
    ]) {
        expect(messages[key], key).toBeTruthy()
    }
})

describe.each([['create'], ['edit']])('送出被擋下時焦點到標題欄(%s)', (page) => {
    it.each([
        ['標題重複', 'The post title has already been taken.', 'post_form.title_error.taken'],
        ['標題空白', 'The post title field is required.', 'post_form.title_error.required'],
    ])('%s:焦點落在標題欄、訊息在標題欄旁且與它關聯、其餘的值都還在', (_, serverMessage, messageId) => {
        failWith({response: {status: 422, data: {message: serverMessage}}})
        renderPage(page)
        makeSavable()
        fireEvent.change(screen.getByRole('combobox', {name: en['store_post.locale.label']}), {target: {value: 'en'}})

        fireEvent.click(saveButton())

        const title = titleInput()
        expect(title).toHaveFocus()
        expect(title).toHaveAttribute('aria-invalid', 'true')
        expect(title).toHaveAccessibleDescription(en[messageId])
        expect(within(screen.getByTestId('post-title-field')).getByText(en[messageId])).toBeVisible()
        expect(within(screen.getByTestId('post-form-actions')).queryByRole('alert')).not.toBeInTheDocument()
        expect(title).toHaveValue('My Post')
        expect(screen.getByTestId('mock-editor')).toHaveValue('Body text')
        expect(screen.getByRole('combobox', {name: en['store_post.locale.label']})).toHaveValue('en')

        fireEvent.change(title, {target: {value: 'Another'}})
        expect(title).not.toHaveAttribute('aria-invalid', 'true')
        expect(screen.queryByText(en[messageId])).not.toBeInTheDocument()
    })
})

describe.each([['create'], ['edit']])('分類與標籤讀取中(%s)', (page) => {
    it('讀取中顯示載入中的佔位,不是空的選單;回來之後顯示選項', () => {
        vi.useFakeTimers()
        try {
            queries.categories = {isPending: true}
            queries.tags = {isPending: true}
            const view = renderPage(page)

            const meta = screen.getByTestId('post-form-meta')
            expect(within(meta).queryByRole('combobox', {name: en['store_post.category.label']})).not.toBeInTheDocument()
            expect(within(meta).queryByRole('combobox', {name: en['tags.field_label']})).not.toBeInTheDocument()
            const placeholders = within(meta).getAllByTestId('post-form-field-placeholder')
            expect(placeholders).toHaveLength(2)
            expect(within(meta).getAllByRole('status')).toHaveLength(2)
            placeholders.forEach(placeholder => expect(placeholder).not.toHaveClass('animate-pulse'))
            act(() => vi.advanceTimersByTime(300))
            within(meta).getAllByTestId('post-form-field-placeholder')
                .forEach(placeholder => expect(placeholder).toHaveClass('animate-pulse'))

            queries.categories = SUCCESS_CATEGORIES
            queries.tags = SUCCESS_TAGS
            view.rerender(pageTree(page))
            expect(within(meta).queryByTestId('post-form-field-placeholder')).not.toBeInTheDocument()
            expect(within(meta).getByRole('combobox', {name: en['store_post.category.label']})).toHaveValue('2')
            expect(within(meta).getByRole('combobox', {name: en['tags.field_label']})).toBeInTheDocument()
        } finally {
            vi.useRealTimers()
        }
    })

    it('讀不到時講出來,按重試會再讀一次', () => {
        const refetchCategories = vi.fn()
        const refetchTags = vi.fn()
        queries.categories = {isError: true, refetch: refetchCategories}
        queries.tags = {isError: true, refetch: refetchTags}
        renderPage(page)

        const meta = screen.getByTestId('post-form-meta')
        expect(within(meta).getByText(en['post_form.load_failed.categories'])).toBeVisible()
        expect(within(meta).getByText(en['post_form.load_failed.tags'])).toBeVisible()
        const [retryCategories, retryTags] = within(meta).getAllByRole('button', {name: en['post_form.retry']})
        fireEvent.click(retryCategories)
        fireEvent.click(retryTags)
        expect(refetchCategories).toHaveBeenCalledTimes(1)
        expect(refetchTags).toHaveBeenCalledTimes(1)
    })
})

describe.each([['create'], ['edit']])('有沒存的修改就離開先問一次(%s)', (page) => {
    it('改了內容之後點頁內連結:先問,選「留下」停在原頁;選「離開」才換頁', async () => {
        renderPage(page)
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

        fireEvent.click(screen.getByRole('link', {name: 'to about'}))
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        expect(screen.queryByText('about page')).not.toBeInTheDocument()

        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.stay']}))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(screen.getByTestId('mock-editor')).toHaveValue('changed')
        expect(screen.queryByText('about page')).not.toBeInTheDocument()

        fireEvent.click(screen.getByRole('link', {name: 'to about'}))
        const again = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(again).getByRole('button', {name: en['post_form.leave.confirm']}))
        expect(await screen.findByText('about page')).toBeInTheDocument()
    })

    it('沒改任何東西時換頁不問', async () => {
        renderPage(page)
        fireEvent.click(screen.getByRole('link', {name: 'to about'}))
        expect(await screen.findByText('about page')).toBeInTheDocument()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('有修改時關分頁 / 重新整理有掛上瀏覽器的離開提醒;沒修改時沒有', () => {
        renderPage(page)
        const clean = new Event('beforeunload', {cancelable: true})
        window.dispatchEvent(clean)
        expect(clean.defaultPrevented).toBe(false)

        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})
        const dirty = new Event('beforeunload', {cancelable: true})
        window.dispatchEvent(dirty)
        expect(dirty.defaultPrevented).toBe(true)
    })
})

describe('按上一頁也先問(瀏覽器歷史)', () => {
    const renderInBrowser = () => {
        window.history.replaceState(null, '', '/about')
        window.history.pushState(null, '', '/edit-post?post_id=487')
        return render(
            <IntlProvider locale="en" messages={en}>
                <BrowserRouter>
                    <Routes>
                        <Route path="/edit-post" element={<EditPost/>}/>
                        <Route path="/about" element={<p>about page</p>}/>
                    </Routes>
                </BrowserRouter>
            </IntlProvider>
        )
    }

    it('改了內容按上一頁:先問,選「留下」還在這一頁,再按上一頁仍會問', async () => {
        renderInBrowser()
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

        act(() => window.history.back())
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        expect(window.location.pathname).toBe('/edit-post')

        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.stay']}))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(window.location.pathname).toBe('/edit-post')

        act(() => window.history.back())
        expect(await screen.findByRole('dialog', {name: en['post_form.leave.title']})).toBeInTheDocument()
    })

    it('選「離開」回到上一頁', async () => {
        renderInBrowser()
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

        act(() => window.history.back())
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.confirm']}))
        const unload = new Event('beforeunload', {cancelable: true})
        window.dispatchEvent(unload)
        expect(unload.defaultPrevented).toBe(false)
        expect(await screen.findByText('about page')).toBeInTheDocument()
        expect(window.location.pathname).toBe('/about')
    })

    it('沒改任何東西時按上一頁直接回去', async () => {
        renderInBrowser()
        act(() => window.history.back())
        expect(await screen.findByText('about page')).toBeInTheDocument()
    })
})

function MePanelOpener() {
    const [open, setOpen] = React.useState(false)
    return <>
        <button type="button" onClick={() => setOpen(true)}>open me panel</button>
        <MePanel open={open} onClose={() => setOpen(false)}/>
    </>
}

function SearchOpener() {
    const [open, setOpen] = React.useState(true)
    const searchedPosts = {isSuccess: true, data: {pages: [{data: [{id: 55, category_id: 2, post_title: 'Found post', post_content: 'body'}]}]}}
    return open ? <SearchResult searchedPosts={searchedPosts} setShowSearchBoxComponent={setOpen} selectedResultIndex={-1}/> : null
}

describe.each([['create'], ['edit']])('用按鈕換頁的地方也先問(%s)', (page) => {
    const renderWith = (extra) => render(
        <IntlProvider locale="en" messages={en}>
            <MemoryRouter initialEntries={[PAGES[page].path]}>
                <Routes>
                    <Route path="/create-post" element={<>{extra}{PAGES.create.element}</>}/>
                    <Route path="/edit-post" element={<>{extra}{PAGES.edit.element}</>}/>
                    <Route path="/settings" element={<p>settings page</p>}/>
                    <Route path="/single-post" element={<p>single post page</p>}/>
                </Routes>
            </MemoryRouter>
        </IntlProvider>
    )
    beforeEach(() => {
        useAuthStore.setState({isLoggedIn: true})
        logout.mutateAsync = vi.fn(async () => useAuthStore.setState({isLoggedIn: false}))
    })

    const expectBrowserPrompt = (expected) => {
        const unload = new Event('beforeunload', {cancelable: true})
        window.dispatchEvent(unload)
        expect(unload.defaultPrevented).toBe(expected)
    }

    it('「我的」面板的登出:有修改先問,留下不登出、離開才登出', async () => {
        renderWith(<MePanelOpener/>)
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

        fireEvent.click(screen.getByRole('button', {name: 'open me panel'}))
        fireEvent.click(await screen.findByRole('button', {name: en['nav.logout_button']}))
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.stay']}))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(logout.mutateAsync).not.toHaveBeenCalled()
        expectBrowserPrompt(true)

        fireEvent.click(screen.getByRole('button', {name: 'open me panel'}))
        fireEvent.click(await screen.findByRole('button', {name: en['nav.logout_button']}))
        const again = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(again).getByRole('button', {name: en['post_form.leave.confirm']}))
        await waitFor(() => expect(logout.mutateAsync).toHaveBeenCalledTimes(1))
    })

    it('電腦寬頁首的登出:有修改先問,留下不登出、離開才登出;沒修改直接登出', async () => {
        mockViewport('desktop')
        const view = renderWith(<Nav/>)
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})
        const logoutButton = () => within(screen.getByTestId('desktop-account')).getByRole('button', {name: en['nav.logout_button']})

        fireEvent.click(logoutButton())
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.stay']}))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(logout.mutateAsync).not.toHaveBeenCalled()

        fireEvent.click(logoutButton())
        const again = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(again).getByRole('button', {name: en['post_form.leave.confirm']}))
        await waitFor(() => expect(logout.mutateAsync).toHaveBeenCalledTimes(1))
        view.unmount()

        localStorage.clear()
        usePostFormStore.getState().clearForm()
        useEditPostFormStore.setState({forms: {}})
        useAuthStore.setState({isLoggedIn: true})
        renderWith(<Nav/>)
        fireEvent.click(logoutButton())
        await waitFor(() => expect(logout.mutateAsync).toHaveBeenCalledTimes(2))
        expect(screen.queryByRole('dialog', {name: en['post_form.leave.title']})).not.toBeInTheDocument()
    })

    it.runIf(page === 'create')('在寫文章頁按「我的 → 寫文章」不問,之後關分頁 / 重新整理仍有離開提醒', async () => {
        renderWith(<MePanelOpener/>)
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

        fireEvent.click(screen.getByRole('button', {name: 'open me panel'}))
        fireEvent.click(await screen.findByRole('button', {name: new RegExp(en['nav.create_post'])}))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(screen.getByTestId('mock-editor')).toHaveValue('changed')
        expectBrowserPrompt(true)
    })

    it('「我的」面板的設定:有修改先問,留下停在原頁、離開才換頁', async () => {
        renderWith(<MePanelOpener/>)
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})

        fireEvent.click(screen.getByRole('button', {name: 'open me panel'}))
        fireEvent.click(await screen.findByRole('button', {name: new RegExp(en['nav.settings'])}))
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.stay']}))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(screen.queryByText('settings page')).not.toBeInTheDocument()
        expect(screen.getByTestId('mock-editor')).toHaveValue('changed')

        fireEvent.click(screen.getByRole('button', {name: 'open me panel'}))
        fireEvent.click(await screen.findByRole('button', {name: new RegExp(en['nav.settings'])}))
        const again = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        fireEvent.click(within(again).getByRole('button', {name: en['post_form.leave.confirm']}))
        expect(await screen.findByText('settings page')).toBeInTheDocument()
    })

    it('頁首搜尋結果:有修改先問,離開才換頁;沒修改直接換頁', async () => {
        const view = renderWith(<SearchOpener/>)
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'changed'}})
        fireEvent.click(document.getElementById('55'))
        const dialog = await screen.findByRole('dialog', {name: en['post_form.leave.title']})
        expect(screen.queryByText('single post page')).not.toBeInTheDocument()
        fireEvent.click(within(dialog).getByRole('button', {name: en['post_form.leave.confirm']}))
        expect(await screen.findByText('single post page')).toBeInTheDocument()
        view.unmount()

        localStorage.clear()
        usePostFormStore.getState().clearForm()
        useEditPostFormStore.setState({forms: {}})
        renderWith(<SearchOpener/>)
        fireEvent.click(document.getElementById('55'))
        expect(await screen.findByText('single post page')).toBeInTheDocument()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
})
