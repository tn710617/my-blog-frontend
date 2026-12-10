/* eslint-disable import/first */
import React from 'react'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {BrowserRouter} from 'react-router'
import {IntlProvider} from 'react-intl'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {http, HttpResponse} from 'msw'
import zh from '../../../locales/zh-TW.json'
import en from '../../../locales/en.json'
import {server} from '../../../mocks/server'
import {mockViewport, resetViewport} from '../../../testUtils/mockViewport'
import {clickablesMissingAppFeel} from '../../../testUtils/clickableFeel'

vi.mock('mapbox-gl', () => {
    class FakeMap {
        on() { return this }
        off() { return this }
        remove() {}
        resize() {}
    }
    return {default: {Map: FakeMap, accessToken: ''}}
})
vi.mock('mapbox-gl/dist/mapbox-gl.css', () => ({}))

import TravelPinsNew from '..'
import {useModalStore} from '../stores/modalStore'
import {useListStore} from '../stores/listStore'
import {useAuthStore} from '../../../stores'
import {youtubeVideoId} from '../utils/travelLinks'

// 地圖點與旅程的 YouTube 影片連結與文章連結(決策 24vsz-1 第 13、14 點)。

const KYOTO = {id: 4, name: '2027 春 京都', started_on: '2027-04-01', ended_on: '2027-04-07', videos: [], posts: []}

const video = (id) => ({url: `https://youtu.be/${id}`, youtube_id: id})
const POST_A = {id: 31, title: '清水寺的早晨', locale: 'zh-TW', is_unpublished: false}
const POST_B = {id: 32, title: 'Kyoto in spring', locale: 'en', is_unpublished: false}

const apiPin = (id, extra = {}) => ({
    id, title: `Pin ${id}`, note: 'nice', visited_at: '2027-04-01', latitude: '34.98', longitude: '135.75',
    photo_url: null, photos: [], voice_notes: [], visibility: 'public', travel_trip: null,
    videos: [], posts: [],
    created_at: '2027-04-01T00:00:00Z', updated_at: '2027-04-01T00:00:00Z', ...extra,
})
const asFrontendPin = (p) => ({...p, coordinates: [Number(p.longitude), Number(p.latitude)]})

let pins
let trips
let writes
let searches

const renderPage = ({locale = 'zh-TW'} = {}) => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <QueryClientProvider client={queryClient}>
            <IntlProvider locale={locale} messages={locale === 'en' ? en : zh}>
                <BrowserRouter>
                    <TravelPinsNew/>
                </BrowserRouter>
            </IntlProvider>
        </QueryClientProvider>
    )
}

const openSheetAt = async (type, data) => {
    act(() => useModalStore.getState().openModal(type, data))
    return screen.findByTestId('pin-sheet')
}

const openEditForm = async (pin = apiPin(7)) => {
    pins = [pin]
    renderPage()
    await waitFor(() => expect(writes.listedPins).toBe(true))
    const sheet = await openSheetAt('form', {pin: asFrontendPin(pin)})
    fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.more']}))
    return sheet
}

const videoInput = (root) => within(root).getByPlaceholderText(zh['travel_pins.links.video_placeholder'])
const addVideo = (root, url) => {
    fireEvent.change(videoInput(root), {target: {value: url}})
    fireEvent.click(within(root).getByRole('button', {name: zh['travel_pins.links.video_add']}))
}
const videoRows = (root) => within(root).queryAllByTestId('video-link-row')
const postRows = (root) => within(root).queryAllByTestId('post-link-row')
const postInput = (root) => within(root).getByPlaceholderText(zh['travel_pins.links.post_search_placeholder'])

beforeEach(() => {
    pins = [apiPin(7)]
    trips = [KYOTO]
    writes = {calls: [], listedPins: false}
    searches = []
    window.history.replaceState(null, '', '/travel-pins-new')
    server.use(
        http.get('*/travel-pins', () => {
            writes.listedPins = true
            return HttpResponse.json({data: pins})
        }),
        http.get('*/travel-trips', () => HttpResponse.json({data: trips})),
        http.get('*/posts', ({request}) => {
            const url = new URL(request.url)
            const search = url.searchParams.get('search')
            const locale = url.searchParams.get('locale')
            searches.push({search, locale})
            const all = [
                {id: POST_A.id, post_title: POST_A.title, locale: 'zh-TW', is_public: true},
                {id: POST_B.id, post_title: POST_B.title, locale: 'en', is_public: true},
            ]
            // 模擬的後端不比對標題,只有這一串回空的,拿來量「沒有符合的文章」
            if (search === 'nothing-matches-this') return HttpResponse.json({data: []})
            if (search === 'server-breaks') return HttpResponse.json({message: 'boom'}, {status: 500})
            return HttpResponse.json({data: all.filter((p) => p.locale === locale)})
        }),
        http.put('*/travel-pins/:id', async ({request, params}) => {
            const body = await request.json()
            writes.calls.push({method: 'PUT', path: `travel-pins/${params.id}`, body})
            return HttpResponse.json({data: apiPin(Number(params.id))})
        }),
        http.patch('*/travel-trips/:id', async ({request, params}) => {
            const body = await request.json()
            writes.calls.push({method: 'PATCH', path: `travel-trips/${params.id}`, body})
            const updated = {
                ...trips.find((t) => String(t.id) === params.id),
                videos: (body.video_urls || []).map((url) => ({url, youtube_id: youtubeVideoId(url)})),
                posts: [POST_A, POST_B].filter((p) => (body.post_ids || []).includes(p.id)),
            }
            trips = trips.map((t) => (t.id === updated.id ? updated : t))
            return HttpResponse.json({data: updated})
        }),
    )
    useAuthStore.setState({isLoggedIn: true})
    useModalStore.setState({activeModal: null, modalData: null})
    useListStore.setState({view: 'map', shownTripId: null, tripCardOpen: null})
    mockViewport('mobile')
})

afterEach(() => {
    act(() => useModalStore.getState().closeModal())
    resetViewport()
})

describe('辨認 YouTube 影片網址(與後端 YouTubeVideoUrl 同一份樣子)', () => {
    it('一般網址、短網址、shorts、live、embed 都認;別的網站、長得像的網域、頻道頁不認', () => {
        expect(youtubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('dQw4w9WgXcQ')
        expect(youtubeVideoId('https://m.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
        expect(youtubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=30')).toBe('dQw4w9WgXcQ')
        expect(youtubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
        expect(youtubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ?si=x')).toBe('dQw4w9WgXcQ')
        expect(youtubeVideoId('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
        expect(youtubeVideoId('https://vimeo.com/76979871')).toBeNull()
        expect(youtubeVideoId('https://www.youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull()
        expect(youtubeVideoId('https://www.youtube.com/channel/UC38IQsAvIsxxjztdMZQtwHA')).toBeNull()
        expect(youtubeVideoId('ftp://youtu.be/dQw4w9WgXcQ')).toBeNull()
        expect(youtubeVideoId('not a url')).toBeNull()
    })
})

describe('表單「更多」裡的影片欄(決策 24vsz-1 第 13 點)', () => {
    it('貼一個 YouTube 網址多一列;貼別的網址當場說明、不加進去', async () => {
        const sheet = await openEditForm()

        addVideo(sheet, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        expect(videoRows(sheet)).toHaveLength(1)
        expect(videoInput(sheet)).toHaveValue('')

        addVideo(sheet, 'https://vimeo.com/76979871')
        expect(videoRows(sheet)).toHaveLength(1)
        expect(within(sheet).getByRole('alert')).toHaveTextContent(zh['travel_pins.links.video_invalid'])
        expect(videoInput(sheet)).toHaveValue('https://vimeo.com/76979871')
    })

    it('已有五支時不能再加,並說明上限', async () => {
        const sheet = await openEditForm(apiPin(7, {videos: ['aaaaaaaaaa1', 'aaaaaaaaaa2', 'aaaaaaaaaa3', 'aaaaaaaaaa4', 'aaaaaaaaaa5'].map(video)}))

        expect(videoRows(sheet)).toHaveLength(5)
        expect(videoInput(sheet)).toBeDisabled()
        expect(within(sheet).getByRole('button', {name: zh['travel_pins.links.video_add']})).toBeDisabled()
        expect(within(sheet).getByText(zh['travel_pins.links.video_limit'])).toBeInTheDocument()
    })

    it('調整順序、移除,儲存時送出排好的整份網址', async () => {
        const sheet = await openEditForm(apiPin(7, {videos: [video('aaaaaaaaaa1'), video('aaaaaaaaaa2'), video('aaaaaaaaaa3')]}))

        fireEvent.click(within(videoRows(sheet)[2]).getByRole('button', {name: zh['travel_pins.links.move_up']}))
        fireEvent.click(within(videoRows(sheet)[0]).getByRole('button', {name: zh['travel_pins.links.remove']}))
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0].body.video_urls).toEqual(['https://youtu.be/aaaaaaaaaa3', 'https://youtu.be/aaaaaaaaaa2'])
    })

    it('沒動影片與文章就不送這兩格(一送就是整份取代)', async () => {
        const sheet = await openEditForm(apiPin(7, {videos: [video('aaaaaaaaaa1')], posts: [POST_A]}))

        fireEvent.change(within(sheet).getByPlaceholderText(zh['travel_pins.form.title_placeholder']), {target: {value: 'Renamed'}})
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0].body).not.toHaveProperty('video_urls')
        expect(writes.calls[0].body).not.toHaveProperty('post_ids')
    })

    it('影片欄與文章欄每一顆按鈕都有手機 App 手感', async () => {
        const sheet = await openEditForm(apiPin(7, {videos: [video('aaaaaaaaaa1'), video('aaaaaaaaaa2')], posts: [POST_A]}))
        fireEvent.change(postInput(sheet), {target: {value: '京都'}})
        await within(sheet).findByRole('button', {name: new RegExp(POST_B.title)})

        expect(clickablesMissingAppFeel(within(sheet).getByTestId('video-links-field'))).toEqual([])
        expect(clickablesMissingAppFeel(within(sheet).getByTestId('post-links-field'))).toEqual([])
    })
})

describe('表單「更多」裡的文章欄(決策 24vsz-1 第 14 點)', () => {
    it('打幾個字列出符合的文章,選一篇加進已連的清單;儲存時送出的是文章的編號', async () => {
        const sheet = await openEditForm()

        fireEvent.change(postInput(sheet), {target: {value: '京都'}})
        const results = await within(sheet).findAllByTestId('post-search-result')
        expect(results).toHaveLength(2)
        expect(searches.map((s) => s.search)).toContain('京都')

        fireEvent.click(within(sheet).getByRole('button', {name: new RegExp(POST_B.title)}))
        expect(postRows(sheet)).toHaveLength(1)
        expect(postRows(sheet)[0]).toHaveTextContent(POST_B.title)

        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.update_button']}))
        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0].body.post_ids).toEqual([POST_B.id])
    })

    it('找文章失敗時當場說明,不是安靜地什麼都不列', async () => {
        const sheet = await openEditForm()
        fireEvent.change(postInput(sheet), {target: {value: 'server-breaks'}})
        expect(await within(sheet).findByRole('alert')).toHaveTextContent(zh['travel_pins.links.post_search_error'])
        expect(within(sheet).queryAllByTestId('post-search-result')).toHaveLength(0)
    })

    it('移除一篇;已連的不再出現在搜尋結果裡;滿五篇不能再找', async () => {
        const five = [31, 32, 33, 34, 35].map((id) => ({id, title: `Post ${id}`, locale: 'en', is_unpublished: false}))
        let sheet = await openEditForm(apiPin(7, {posts: [POST_A]}))
        fireEvent.change(postInput(sheet), {target: {value: 'k'}})
        await within(sheet).findByRole('button', {name: new RegExp(POST_B.title)})
        expect(within(sheet).getAllByTestId('post-search-result')).toHaveLength(1)

        fireEvent.click(within(postRows(sheet)[0]).getByRole('button', {name: zh['travel_pins.links.remove']}))
        expect(postRows(sheet)).toHaveLength(0)

        act(() => useModalStore.getState().closeModal())
        sheet = await openSheetAt('form', {pin: asFrontendPin(apiPin(8, {posts: five}))})
        fireEvent.click(within(sheet).getByRole('button', {name: zh['travel_pins.form.more']}))
        expect(postInput(sheet)).toBeDisabled()
        expect(within(sheet).getByText(zh['travel_pins.links.post_limit'])).toBeInTheDocument()
    })
})

describe('地圖點內容上的影片(決策 24vsz-1 第 13 點)', () => {
    const PIN = asFrontendPin(apiPin(7, {videos: [video('aaaaaaaaaa1'), video('bbbbbbbbbb2')]}))

    it('兩支影片是兩張縮圖、沒有播放器框;點第一張才在原地載入播放器,第二張仍是縮圖', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        const videos = within(sheet).getByTestId('travel-videos')

        expect(within(videos).getAllByTestId('video-thumbnail')).toHaveLength(2)
        expect(videos.querySelector('iframe')).toBeNull()

        fireEvent.click(within(videos).getAllByTestId('video-thumbnail')[0])

        const frames = videos.querySelectorAll('iframe')
        expect(frames).toHaveLength(1)
        expect(frames[0].getAttribute('src')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/aaaaaaaaaa1\?/)
        expect(frames[0].getAttribute('src')).toContain('autoplay=1')
        expect(within(videos).getAllByTestId('video-thumbnail')).toHaveLength(1)
    })

    it('每支旁邊「到 YouTube 看」在新分頁打開那支影片', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        const links = within(sheet).getAllByRole('link', {name: new RegExp(zh['travel_pins.links.watch_on_youtube'])})

        expect(links).toHaveLength(2)
        expect(links[0]).toHaveAttribute('href', 'https://www.youtube.com/watch?v=aaaaaaaaaa1')
        expect(links[0]).toHaveAttribute('target', '_blank')
        expect(links[0].getAttribute('rel')).toContain('noopener')
        expect(links[1]).toHaveAttribute('href', 'https://www.youtube.com/watch?v=bbbbbbbbbb2')
    })

    it('後端認不出編號的那一支不畫縮圖', async () => {
        renderPage()
        const pin = asFrontendPin(apiPin(7, {videos: [video('aaaaaaaaaa1'), {url: 'https://example.com/x', youtube_id: null}]}))
        const sheet = await openSheetAt('display', {pin, pinId: pin.id})
        expect(within(sheet).getAllByTestId('video-thumbnail')).toHaveLength(1)
    })

    it('沒有影片的點沒有影片那一區;縮圖與「到 YouTube 看」有手機 App 手感', async () => {
        renderPage()
        let sheet = await openSheetAt('display', {pin: PIN, pinId: PIN.id})
        expect(clickablesMissingAppFeel(within(sheet).getByTestId('travel-videos'))).toEqual([])

        act(() => useModalStore.getState().closeModal())
        sheet = await openSheetAt('display', {pin: asFrontendPin(apiPin(8)), pinId: 8})
        expect(within(sheet).queryByTestId('travel-videos')).toBeNull()
    })
})

describe('地圖點內容上的「相關文章」(決策 24vsz-1 第 14 點)', () => {
    it('連了兩篇:兩個指向文章頁的連結;帶未公開標記的那一篇旁有標示', async () => {
        const pin = asFrontendPin(apiPin(7, {posts: [POST_A, {...POST_B, is_unpublished: true}]}))
        renderPage()
        const sheet = await openSheetAt('display', {pin, pinId: pin.id})
        const related = within(sheet).getByTestId('travel-related-posts')

        expect(within(related).getByText(zh['travel_pins.links.related_posts'])).toBeInTheDocument()
        const links = within(related).getAllByRole('link')
        expect(links.map((a) => a.getAttribute('href'))).toEqual([`/single-post?post_id=${POST_A.id}`, `/single-post?post_id=${POST_B.id}`])
        expect(links[0]).toHaveTextContent(POST_A.title)
        const badges = within(related).getAllByTestId('post-unpublished-badge')
        expect(badges).toHaveLength(1)
        expect(links[1].closest('li')).toContainElement(badges[0])
        expect(clickablesMissingAppFeel(related)).toEqual([])
    })

    it('一篇都沒有時不顯示這一區', async () => {
        renderPage()
        const sheet = await openSheetAt('display', {pin: asFrontendPin(apiPin(8)), pinId: 8})
        expect(within(sheet).queryByTestId('travel-related-posts')).toBeNull()
    })
})

describe('清單上有影片的那一則有小圖示(45vsz 交辦)', () => {
    it('有影片的點標題那一列多一個 🎬,沒有的沒有', async () => {
        pins = [apiPin(7, {videos: [video('aaaaaaaaaa1'), video('bbbbbbbbbb2')]}), apiPin(8)]
        useListStore.setState({view: 'list'})
        renderPage()

        const badges = await screen.findAllByTestId('pin-list-video')
        expect(badges).toHaveLength(1)
        expect(badges[0]).toHaveTextContent('有 2 支影片')
        expect(badges[0].closest('li')).toHaveAttribute('data-pin-id', '7')
    })
})

describe('旅程的影片與文章(決策 24vsz-1 第 13、14 點,掛在 45vsz 的旅程顯示區)', () => {
    it('管理者在旅程的顯示區加一支影片與一篇文章:送出的是那一趟的修改;之後那一區看得到縮圖與文章連結', async () => {
        pins = [apiPin(7, {travel_trip: {id: KYOTO.id, name: KYOTO.name}})]
        useListStore.setState({view: 'list'})
        renderPage()
        const panel = await screen.findByTestId(`trip-panel-list-${KYOTO.id}`)

        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.links.trip_edit']}))
        addVideo(panel, 'https://youtu.be/dQw4w9WgXcQ')
        fireEvent.change(postInput(panel), {target: {value: '清水'}})
        fireEvent.click(await within(panel).findByRole('button', {name: new RegExp(POST_A.title)}))
        fireEvent.click(within(panel).getByRole('button', {name: zh['travel_pins.links.trip_save']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0]).toEqual({
            method: 'PATCH',
            path: `travel-trips/${KYOTO.id}`,
            body: {video_urls: ['https://youtu.be/dQw4w9WgXcQ'], post_ids: [POST_A.id]},
        })

        await waitFor(() => expect(within(panel).getAllByTestId('video-thumbnail')).toHaveLength(1))
        expect(within(panel).getByRole('link', {name: new RegExp(POST_A.title)})).toHaveAttribute('href', `/single-post?post_id=${POST_A.id}`)
        expect(within(panel).queryByPlaceholderText(zh['travel_pins.links.video_placeholder'])).toBeNull()
        expect(clickablesMissingAppFeel(panel)).toEqual([])
    })

    it('地圖旁卡片編輯到一半換成另一趟:編輯器不沿用前一趟的草稿,儲存送出的是後一趟自己的連結', async () => {
        const OSAKA = {id: 5, name: '大阪', started_on: '2027-05-01', ended_on: '2027-05-01', videos: [video('bbbbbbbbbb2')], posts: []}
        trips = [{...KYOTO, videos: [video('aaaaaaaaaa1')], posts: [POST_A]}, OSAKA]
        pins = [apiPin(7, {travel_trip: {id: KYOTO.id, name: KYOTO.name}}), apiPin(8, {visited_at: '2027-05-01', travel_trip: {id: 5, name: '大阪'}})]
        // 手機寬的卡片預設收著(決策 26vsz-1 第 6 點),這裡是使用者展開之後
        useListStore.setState({view: 'map', shownTripId: KYOTO.id, tripCardOpen: true})
        renderPage()

        const kyotoCard = await screen.findByTestId(`trip-panel-map-${KYOTO.id}`)
        fireEvent.click(await within(kyotoCard).findByRole('button', {name: zh['travel_pins.links.trip_edit']}))
        addVideo(kyotoCard, 'https://youtu.be/dQw4w9WgXcQ')

        act(() => useListStore.setState({shownTripId: OSAKA.id}))
        const osakaCard = await screen.findByTestId('trip-panel-map-5')
        expect(within(osakaCard).queryByTestId('trip-links-editor')).toBeNull()

        fireEvent.click(within(osakaCard).getByRole('button', {name: zh['travel_pins.links.trip_edit']}))
        expect(videoRows(osakaCard)).toHaveLength(1)
        expect(within(videoRows(osakaCard)[0]).getByText('https://youtu.be/bbbbbbbbbb2')).toBeInTheDocument()
        fireEvent.click(within(osakaCard).getByRole('button', {name: zh['travel_pins.links.trip_save']}))

        await waitFor(() => expect(writes.calls).toHaveLength(1))
        expect(writes.calls[0]).toEqual({method: 'PATCH', path: 'travel-trips/5', body: {video_urls: ['https://youtu.be/bbbbbbbbbb2'], post_ids: []}})
    })

    it('地圖旁卡片在播影片時收合:播放器停掉、展開後換回縮圖(需求方 2026-12-10 拍板,grill-59vsz 第 1 題)', async () => {
        trips = [{...KYOTO, videos: [video('aaaaaaaaaa1')], posts: []}]
        pins = [apiPin(7, {travel_trip: {id: KYOTO.id, name: KYOTO.name}})]
        useListStore.setState({view: 'map', shownTripId: KYOTO.id, tripCardOpen: true})
        renderPage()

        const panel = await screen.findByTestId(`trip-panel-map-${KYOTO.id}`)
        fireEvent.click(await within(panel).findByTestId('video-thumbnail'))
        expect(panel.querySelector('iframe')).not.toBeNull()
        const card = screen.getByTestId('selected-trip-card')
        fireEvent.click(within(card).getByRole('button', {name: zh['travel_pins.list.trip_card_collapse']}))
        expect(document.querySelector('iframe')).toBeNull()
        fireEvent.click(within(card).getByRole('button', {name: zh['travel_pins.list.trip_card_expand']}))

        expect(panel.querySelector('iframe')).toBeNull()
        expect(within(panel).getByTestId('video-thumbnail')).toBeVisible()
    })

    it('地圖旁卡片編輯到一半收合再展開:填進去的影片與文章都還在(收合只停播影片,不卸下顯示區)', async () => {
        trips = [{...KYOTO, videos: [], posts: []}]
        pins = [apiPin(7, {travel_trip: {id: KYOTO.id, name: KYOTO.name}})]
        useListStore.setState({view: 'map', shownTripId: KYOTO.id, tripCardOpen: true})
        renderPage()

        const panel = await screen.findByTestId(`trip-panel-map-${KYOTO.id}`)
        fireEvent.click(await within(panel).findByRole('button', {name: zh['travel_pins.links.trip_edit']}))
        addVideo(panel, 'https://youtu.be/dQw4w9WgXcQ')
        fireEvent.change(postInput(panel), {target: {value: '清水'}})
        fireEvent.click(await within(panel).findByRole('button', {name: new RegExp(POST_A.title)}))
        const card = screen.getByTestId('selected-trip-card')
        fireEvent.click(within(card).getByRole('button', {name: zh['travel_pins.list.trip_card_collapse']}))
        expect(panel).not.toBeVisible()
        fireEvent.click(within(card).getByRole('button', {name: zh['travel_pins.list.trip_card_expand']}))

        expect(videoRows(panel)).toHaveLength(1)
        expect(within(videoRows(panel)[0]).getByText('https://youtu.be/dQw4w9WgXcQ')).toBeVisible()
        expect(within(panel).getByText(POST_A.title)).toBeVisible()
        expect(writes.calls).toHaveLength(0)
    })

    it('訪客在同一區看到縮圖與相關文章,沒有編輯鈕;沒有連結的旅程那一區不佔位置', async () => {
        useAuthStore.setState({isLoggedIn: false})
        const OSAKA = {id: 5, name: '大阪', started_on: '2027-05-01', ended_on: '2027-05-01', videos: [], posts: []}
        trips = [{...KYOTO, videos: [video('aaaaaaaaaa1')], posts: [POST_A]}, OSAKA]
        pins = [apiPin(7, {travel_trip: {id: KYOTO.id, name: KYOTO.name}}), apiPin(8, {visited_at: '2027-05-01', travel_trip: {id: 5, name: '大阪'}})]
        useListStore.setState({view: 'list'})
        renderPage()

        const panel = await screen.findByTestId(`trip-panel-list-${KYOTO.id}`)
        await waitFor(() => expect(within(panel).getAllByTestId('video-thumbnail')).toHaveLength(1))
        expect(within(panel).getByRole('link', {name: new RegExp(POST_A.title)})).toBeInTheDocument()
        expect(within(panel).queryByRole('button', {name: zh['travel_pins.links.trip_edit']})).toBeNull()
        expect(screen.getByTestId('trip-panel-list-5')).toBeEmptyDOMElement()

        // 選了那一趟時地圖旁的卡片裡也有同一區
        act(() => useListStore.setState({view: 'map', shownTripId: KYOTO.id, tripCardOpen: true}))
        const card = await screen.findByTestId(`trip-panel-map-${KYOTO.id}`)
        expect(within(card).getAllByTestId('video-thumbnail')).toHaveLength(1)
        expect(within(card).getByRole('link', {name: new RegExp(POST_A.title)})).toBeInTheDocument()
    })
})

describe('中文與英文介面的新字', () => {
    const visibleKeys = () => (document.body.textContent.match(/travel_pins\.[\w.]+/g) || [])

    it('這張票新增的每一個字串鍵,兩份翻譯檔都有', () => {
        const ours = (messages) => Object.keys(messages).filter((key) => key.startsWith('travel_pins.links.'))
        expect(ours(zh).length).toBeGreaterThan(15)
        expect(ours(zh).filter((key) => !(key in en))).toEqual([])
        expect(ours(en).filter((key) => !(key in zh))).toEqual([])
    })

    it('英文介面:表單的影片與文章欄、點內容、旅程顯示區都看不到未翻譯的鍵名', async () => {
        pins = [apiPin(7, {
            travel_trip: {id: KYOTO.id, name: KYOTO.name},
            videos: [video('aaaaaaaaaa1')],
            posts: [{...POST_A, is_unpublished: true}],
        })]
        trips = [{...KYOTO, videos: [video('aaaaaaaaaa1')], posts: [POST_A]}]
        useListStore.setState({view: 'list'})
        renderPage({locale: 'en'})
        const panel = await screen.findByTestId(`trip-panel-list-${KYOTO.id}`)
        await within(panel).findAllByTestId('video-thumbnail')
        fireEvent.click(within(panel).getByRole('button', {name: en['travel_pins.links.trip_edit']}))
        expect(visibleKeys()).toEqual([])

        const pin = asFrontendPin(pins[0])
        let sheet = await openSheetAt('display', {pin, pinId: pin.id})
        fireEvent.click(within(sheet).getAllByTestId('video-thumbnail')[0])
        expect(within(sheet).getByText(en['travel_pins.links.related_posts'])).toBeInTheDocument()
        expect(visibleKeys()).toEqual([])

        act(() => useModalStore.getState().closeModal())
        sheet = await openSheetAt('form', {pin})
        fireEvent.click(within(sheet).getByRole('button', {name: en['travel_pins.form.more']}))
        fireEvent.change(within(sheet).getByPlaceholderText(en['travel_pins.links.video_placeholder']), {target: {value: 'https://vimeo.com/1'}})
        fireEvent.click(within(sheet).getByRole('button', {name: en['travel_pins.links.video_add']}))
        fireEvent.change(within(sheet).getByPlaceholderText(en['travel_pins.links.post_search_placeholder']), {target: {value: 'nothing-matches-this'}})
        await within(sheet).findByText(en['travel_pins.links.post_no_results'])
        expect(within(sheet).getByRole('alert')).toBeInTheDocument()
        expect(visibleKeys()).toEqual([])
    })
})
