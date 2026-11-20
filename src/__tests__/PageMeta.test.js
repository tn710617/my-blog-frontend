/* eslint-disable import/first */
import React from 'react'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {render, screen, waitFor, within} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../mocks/server'
import en from '../locales/en.json'
import zhTW from '../locales/zh-TW.json'
import {useAuthStore} from '../stores'

// 票 13(決策 17-1 第 5 點):每頁自己的分頁標題與說明、找不到頁。
// 這裡只驗標題、說明與找不到頁;各頁本身的內容由各自的測試守,所以把重的子元件換成空殼。
vi.mock('../Pages/SinglePost/PostBody', () => ({default: () => <div>Body</div>}))
vi.mock('../Components/Nav', () => ({default: () => <nav>nav</nav>}))
vi.mock('../Components/Footer', () => ({default: () => <footer>footer</footer>}))
vi.mock('../Components/LoginModal', () => ({default: () => null}))
vi.mock('../Components/CheckLogin', () => ({default: () => null}))
vi.mock('../Pages/About/PostsTimeline', () => ({default: () => null}))
vi.mock('../Pages/About/Portfolio', () => ({default: () => null}))
vi.mock('../Pages/TravelPinsNew/components/MapContainer', () => ({default: () => <div>map</div>}))
vi.mock('../Pages/TravelPinsNew/components/SymbolsManager', () => ({default: () => null}))
vi.mock('../Pages/TravelPinsNew/components/OverlayRoot', () => ({default: () => null}))
vi.mock('../Pages/TravelPinsNew/components/MapLoadingIndicator', () => ({default: () => null}))

import App from '../App'

const messagesOf = {en, 'zh-TW': zhTW}

// 各頁是延遲載入的(票 12);整套一起跑時第一次載入一頁可能超過預設的 1 秒
const WAIT = {timeout: 10000}
vi.setConfig({testTimeout: 30000})

const renderApp = (path, locale = 'en') => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale={locale} messages={messagesOf[locale]}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={[path]}>
                    <App/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const description = () => document.querySelector('meta[name="description"]')?.getAttribute('content')

const markdownPost = {
    id: 7,
    post_title: 'How I Tuned Nginx Gzip',
    post_content: '## # Why\n\nThe **bundle** was _4.7 MB_ without [compression](https://example.test).\n\n' + 'x'.repeat(400),
    is_public: true,
    category_id: 1,
    category: {category_name: 'general'},
    tags: [],
    created_at: '2024-01-01',
    updated_at: '2024-01-02',
    locale: 'en',
}

beforeEach(() => {
    useAuthStore.setState({isLoggedIn: false})
    // 「關於我」的文章年表會打這支;內容與本檔無關,回空的
    server.use(http.get('*/grouped-posts', () => HttpResponse.json({data: {}})))
})

describe('文章頁的分頁標題與說明', () => {
    // 票 29vsz:文章頁是延遲載入的,第一次載入它的程式(轉譯整串 import)佔了第一條測試大部分時間,
    // 整套一起跑、機器忙時會把下面 10 秒的等待吃光。先在這裡載好(App 裡 lazy 的 import 之後會直接拿到同一份),
    // 測試裡的等待就只剩畫面與假 API 的時間;這一步自己給寬的時限。
    beforeAll(() => import('../Pages/SinglePost'), 120000)

    it('分頁標題含文章標題,說明是去掉 Markdown 記號的開頭一段', async () => {
        server.use(http.get('*/posts/:id', () => HttpResponse.json({data: markdownPost})))
        renderApp('/single-post?post_id=7')

        expect(await screen.findByText('How I Tuned Nginx Gzip', {}, WAIT)).toBeInTheDocument()
        await waitFor(() => expect(document.title).toContain('How I Tuned Nginx Gzip'), WAIT)
        expect(description()).toMatch(/^Why The bundle was 4\.7 MB without compression\. x+/)
        expect(description().length).toBeLessThanOrEqual(150)
    })

    it('離開文章頁後,分頁標題不再是那篇文章', async () => {
        server.use(http.get('*/posts/:id', () => HttpResponse.json({data: markdownPost})))
        const {unmount} = renderApp('/single-post?post_id=7')
        await waitFor(() => expect(document.title).toContain('How I Tuned Nginx Gzip'), WAIT)

        unmount()

        expect(document.title).not.toContain('How I Tuned Nginx Gzip')
        expect(description() ?? '').not.toContain('bundle')
    })
})

describe('不設標題的頁面只顯示站名', () => {
    // 驗收第 5 條:index.html 的預設標題就是站名;沒有自己標題的頁(例如 CSS 示範頁)與離開某頁還原後都是它
    beforeEach(() => {
        document.title = 'Learn or Die'
    })

    it('index.html 的預設標題是「Learn or Die」', () => {
        const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')
        expect(html).toContain('<title>Learn or Die</title>')
    })

    it('render 不設標題的頁面,document.title 等於「Learn or Die」', async () => {
        renderApp('/demo/css-position')
        await waitFor(() => expect(screen.queryByTestId('page-loading')).not.toBeInTheDocument(), WAIT)
        expect(document.title).toBe('Learn or Die')
    })

    it('離開有標題的頁之後,document.title 回到「Learn or Die」', async () => {
        const {unmount} = renderApp('/about')
        await waitFor(() => expect(document.title).toBe(`${en['page_title.about']} | Learn or Die`), WAIT)
        unmount()
        expect(document.title).toBe('Learn or Die')
    })
})

describe('首頁、「關於我」、旅遊地圖各有自己的分頁標題', () => {
    const titleOf = async (path, locale = 'en') => {
        const {unmount} = renderApp(path, locale)
        let title
        await waitFor(() => {
            title = document.title
            expect(title).toContain(' | ')
            // 頁面是延遲載入的,等那一頁真的掛上去、標題換成它自己的
            expect(screen.queryByTestId('page-loading')).not.toBeInTheDocument()
        }, WAIT)
        unmount()
        return title
    }

    it('三頁的標題互不相同', async () => {
        const titles = [await titleOf('/'), await titleOf('/about'), await titleOf('/travel-pins-new')]
        expect(new Set(titles).size).toBe(3)
    })

    it('「關於我」的標題跟著語系切換', async () => {
        const enTitle = await titleOf('/about', 'en')
        const zhTitle = await titleOf('/about', 'zh-TW')
        expect(enTitle).not.toBe(zhTitle)
        expect(enTitle).toContain(en['page_title.about'])
        expect(zhTitle).toContain(zhTW['page_title.about'])
    })
})

describe('找不到頁', () => {
    const expectNotFound = async (locale) => {
        const page = await screen.findByTestId('not-found', {}, WAIT)
        const home = within(page).getByRole('link', {name: messagesOf[locale]['not_found.back_home']})
        expect(home).toHaveAttribute('href', '/')
        const other = locale === 'en' ? zhTW : en
        expect(within(page).queryByText(other['not_found.title'])).not.toBeInTheDocument()
        expect(within(page).queryByText(other['not_found.message'])).not.toBeInTheDocument()
        expect(within(page).getByText(messagesOf[locale]['not_found.title'])).toBeInTheDocument()
        if (locale === 'en') expect(page.textContent).not.toMatch(/[一-鿿]/)
        return page
    }

    it.each(['en', 'zh-TW'])('不存在的網址顯示找不到頁(%s)', async (locale) => {
        renderApp('/no-such-page', locale)
        await expectNotFound(locale)
        await waitFor(() => expect(document.title).toContain(messagesOf[locale]['not_found.title']), WAIT)
    })

    it.each(['en', 'zh-TW'])('文章不存在(API 回 404)顯示找不到頁(%s)', async (locale) => {
        server.use(http.get('*/posts/:id', () => HttpResponse.json({message: 'Not Found'}, {status: 404})))
        renderApp('/single-post?post_id=99999', locale)
        await expectNotFound(locale)
    })

    it('訪客開不公開的文章(後端回 403)跳回首頁,不顯示找不到頁也不顯示文章', async () => {
        // 後端 PostPolicy::view 對訪客讀不公開文章回 403、不帶內容;`useAxios` 收到 403 導回首頁。
        // 驗收第 3 條照這個行為改寫(票 13 grill-13 第二次,需求方拍板)
        server.use(http.get('*/posts/:id', () => HttpResponse.json({message: 'This action is unauthorized.'}, {status: 403})))
        renderApp('/single-post?post_id=7')
        await waitFor(() => expect(document.title).toBe(`${en['page_title.home']} | Learn or Die`), WAIT)
        expect(screen.queryByTestId('not-found')).not.toBeInTheDocument()
        expect(screen.queryByText('How I Tuned Nginx Gzip')).not.toBeInTheDocument()
    })

    // 防禦:後端今天不會對訪客回 200 帶 is_public:false(見上一條);萬一回了,畫面也不露出內容
    it('未登入時,回應若帶不公開的文章,畫面顯示找不到頁', async () => {
        server.use(http.get('*/posts/:id', () => HttpResponse.json({data: {...markdownPost, is_public: false}})))
        renderApp('/single-post?post_id=7')
        await expectNotFound('en')
        expect(screen.queryByText('How I Tuned Nginx Gzip')).not.toBeInTheDocument()
    })

    it('登入後,不公開的文章照常顯示(作者要看得到自己的草稿)', async () => {
        useAuthStore.setState({isLoggedIn: true})
        server.use(http.get('*/posts/:id', () => HttpResponse.json({data: {...markdownPost, is_public: false}})))
        renderApp('/single-post?post_id=7')
        expect(await screen.findByText('How I Tuned Nginx Gzip', {}, WAIT)).toBeInTheDocument()
        expect(screen.queryByTestId('not-found')).not.toBeInTheDocument()
    })

    it('網址沒帶文章編號也顯示找不到頁', async () => {
        renderApp('/single-post')
        await expectNotFound('en')
    })
})
