import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import PendingRevisions from '../PendingRevisions'

// 待審區的修訂版(決策 31ve4-1 第 13 點):與原文並排、差異標色,發布與丟棄各打對應的 API
const revision = (overrides = {}) => ({
    post_id: 70,
    version: 3,
    post_title: 'Queues, revised',
    post_content: 'We retry jobs with backoff.',
    created_at: '2026-12-20T08:00:00Z',
    updated_at: '2026-12-21T09:30:00Z',
    post: {
        id: 70,
        post_title: 'Queues',
        post_content: 'We retry jobs forever.',
        locale: 'en',
        is_public: true,
        updated_at: '2026-11-01T00:00:00Z',
    },
    ...overrides,
})

let revisions
let calls

const page = (data, {page: current = 1, lastPage = 1, total = data.length} = {}) =>
    ({data, links: {}, meta: {current_page: current, last_page: lastPage, per_page: 20, total}})

beforeEach(() => {
    revisions = [revision()]
    calls = []
    server.use(
        http.get('*/posts/revisions', () => HttpResponse.json(page(revisions))),
        http.post('*/posts/:id/revision/publish', async ({params, request}) => {
            calls.push({method: 'POST', postId: Number(params.id), body: await request.json()})
            revisions = revisions.filter(r => r.post_id !== Number(params.id))
            return HttpResponse.json({data: {id: Number(params.id)}})
        }),
        http.delete('*/posts/:id/revision', async ({params, request}) => {
            calls.push({method: 'DELETE', postId: Number(params.id), body: await request.json()})
            revisions = revisions.filter(r => r.post_id !== Number(params.id))
            return new HttpResponse(null, {status: 204})
        }),
    )
})

const renderSection = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale="en" messages={en}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/settings']}>
                    <PendingRevisions/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const card = async () => screen.findByRole('article', {name: 'Queues, revised'})

describe('PendingRevisions', () => {
    it('marks inserted and deleted words with different styles, side by side with the original', async () => {
        renderSection()
        const article = await card()

        const sideBySide = within(article).getByTestId('revision-side-by-side')
        const original = within(sideBySide).getByRole('region', {name: en['settings.revisions.original']})
        const revised = within(sideBySide).getByRole('region', {name: en['settings.revisions.revised']})

        const deleted = within(original).getAllByText('forever', {selector: 'del'})[0]
        const inserted = within(revised).getAllByText('with backoff', {selector: 'ins'})[0]
        expect(deleted.className).not.toBe('')
        expect(inserted.className).not.toBe('')
        expect(deleted.className).not.toBe(inserted.className)
        expect(within(original).queryByText('with backoff', {selector: 'ins'})).toBeNull()
        expect(within(revised).queryByText('forever', {selector: 'del'})).toBeNull()

        const unified = within(article).getByTestId('revision-unified')
        expect(within(unified).getByText('forever', {selector: 'del'})).toBeInTheDocument()
        expect(within(unified).getByText('with backoff', {selector: 'ins'})).toBeInTheDocument()
    })

    it('publish asks first, then posts the version it showed and removes the card', async () => {
        renderSection()
        const article = await card()

        fireEvent.click(within(article).getByRole('button', {name: en['settings.revisions.publish_button']}))
        const sheet = await screen.findByRole('dialog')
        expect(calls).toEqual([])
        fireEvent.click(within(sheet).getByRole('button', {name: en['settings.revisions.publish_button']}))

        await waitFor(() => expect(calls).toEqual([{method: 'POST', postId: 70, body: {version: 3}}]))
        await waitFor(() => expect(screen.queryByRole('article', {name: 'Queues, revised'})).toBeNull())
    })

    it('pressing confirm twice sends one request', async () => {
        renderSection()
        const article = await card()

        fireEvent.click(within(article).getByRole('button', {name: en['settings.revisions.publish_button']}))
        const confirm = within(await screen.findByRole('dialog')).getByRole('button', {name: en['settings.revisions.publish_button']})
        fireEvent.click(confirm)
        fireEvent.click(confirm)

        await waitFor(() => expect(screen.queryByRole('article', {name: 'Queues, revised'})).toBeNull())
        expect(calls).toHaveLength(1)
    })

    it('discard asks first, then deletes the version it showed and removes the card', async () => {
        renderSection()
        const article = await card()

        fireEvent.click(within(article).getByRole('button', {name: en['settings.revisions.discard_button']}))
        const sheet = await screen.findByRole('dialog')
        fireEvent.click(within(sheet).getByRole('button', {name: en['settings.revisions.discard_button']}))

        await waitFor(() => expect(calls).toEqual([{method: 'DELETE', postId: 70, body: {version: 3}}]))
        await waitFor(() => expect(screen.queryByRole('article', {name: 'Queues, revised'})).toBeNull())
        expect(await screen.findByText(en['settings.revisions.empty'])).toBeInTheDocument()
    })

    it('when the AI replaced the revision meanwhile, publish is refused, the card comes back and says why', async () => {
        server.use(http.post('*/posts/:id/revision/publish', () => HttpResponse.json({message: 'replaced'}, {status: 409})))
        renderSection()
        const article = await card()

        fireEvent.click(within(article).getByRole('button', {name: en['settings.revisions.publish_button']}))
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', {name: en['settings.revisions.publish_button']}))

        expect(await screen.findByText(en['settings.revisions.conflict'])).toBeInTheDocument()
        expect(await card()).toBeInTheDocument()
    })

    it('shows an empty state that says where revisions come from', async () => {
        revisions = []
        renderSection()

        expect(await screen.findByText(en['settings.revisions.empty'])).toBeInTheDocument()
        expect(screen.getByText(en['settings.revisions.empty_next'])).toBeInTheDocument()
    })

    it('shows a retry button when loading fails', async () => {
        let fail = true
        server.use(http.get('*/posts/revisions', () => fail
            ? HttpResponse.json({}, {status: 500})
            : HttpResponse.json(page(revisions))))
        renderSection()

        const retry = await screen.findByRole('button', {name: en['settings.retry_button']})
        fail = false
        fireEvent.click(retry)

        expect(await card()).toBeInTheDocument()
    })

    it('says it is admin-only when the server refuses with 403', async () => {
        server.use(http.get('*/posts/revisions', () => HttpResponse.json({}, {status: 403})))
        renderSection()

        expect(await screen.findByText(en['settings.revisions.forbidden'])).toBeInTheDocument()
    })

    it('loads the next page on demand', async () => {
        server.use(http.get('*/posts/revisions', ({request}) => {
            const current = Number(new URL(request.url).searchParams.get('page') || '1')
            const data = current === 1
                ? [revision()]
                : [revision({post_id: 71, post_title: 'Second page revision', post: {...revision().post, id: 71}})]
            return HttpResponse.json(page(data, {page: current, lastPage: 2, total: 2}))
        }))
        renderSection()
        await card()

        fireEvent.click(screen.getByRole('button', {name: en['settings.revisions.load_more']}))

        expect(await screen.findByRole('article', {name: 'Second page revision'})).toBeInTheDocument()
        expect(screen.queryByRole('button', {name: en['settings.revisions.load_more']})).toBeNull()
    })

    it('collapses a long unchanged stretch and expands it on request', async () => {
        const filler = 'unchanged '.repeat(200)
        revisions = [revision({
            post_content: `${filler}new ending`,
            post: {...revision().post, post_content: `${filler}old ending`},
        })]
        renderSection()
        const unified = within(await card()).getByTestId('revision-unified')

        const expand = within(unified).getByRole('button', {name: /unchanged/i})
        expect(unified.textContent.length).toBeLessThan(filler.length)
        fireEvent.click(expand)

        expect(unified.textContent).toContain(filler.trim())
    })
})
