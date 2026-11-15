/* eslint-disable import/first */
import React from 'react'
import {render, screen, fireEvent, waitFor, within} from '@testing-library/react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter} from 'react-router'
import {http, HttpResponse} from 'msw'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import zhTW from '../../../locales/zh-TW.json'

// passkey 管理的行為由 Passkeys.test.js 守;這裡只確認它是設定頁的一區
vi.mock('../../../APIs/passkeys', () => ({
    usePasskeys: () => ({isLoading: false, isError: false, isSuccess: true, data: []}),
    useRegisterPasskey: () => ({mutateAsync: vi.fn(), isPending: false}),
    useRenamePasskey: () => ({mutateAsync: vi.fn(), isPending: false}),
    useDeletePasskey: () => ({mutateAsync: vi.fn(), isPending: false}),
}))

import Settings from '..'

// 票 18(決策 18-1 第 5、6 點):後台設定頁 —— passkey 管理、AI 鑰匙、待審草稿;票 25vsz 加標籤管理(行為由 TagManagement.test.js 守)
let keys
let drafts
const revoked = vi.fn()

beforeEach(() => {
    keys = [{id: 1, name: 'old key', created_at: '2026-11-01T08:00:00+00:00', last_used_at: null}]
    drafts = [
        {id: 70, post_title: 'AI draft one', created_at: '2026-11-13T00:00:00Z', locale: 'zh-TW', is_draft: true},
        {id: 71, post_title: 'AI draft two', created_at: '2026-11-14T00:00:00Z', locale: 'en', is_draft: true},
    ]
    revoked.mockReset()
    server.use(
        http.get('*/ai-keys', () => HttpResponse.json({data: keys})),
        http.post('*/ai-keys', async ({request}) => {
            const {name} = await request.json()
            const key = {id: 2, name: name ?? 'AI key', created_at: '2026-11-14T00:00:00+00:00', last_used_at: null}
            keys = [key, ...keys]
            return HttpResponse.json({data: {...key, plain_text_token: '2|secret-plain-text'}}, {status: 201})
        }),
        http.delete('*/ai-keys/:id', ({params}) => {
            revoked(Number(params.id))
            keys = keys.filter(k => k.id !== Number(params.id))
            return new HttpResponse(null, {status: 204})
        }),
        http.get('*/posts/drafts', () => HttpResponse.json({data: drafts})),
    )
})

const renderSettings = () => {
    const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}}})
    return render(
        <IntlProvider locale="en" messages={en}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter initialEntries={['/settings']}>
                    <Settings/>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    )
}

const region = (name) => screen.getByRole('region', {name})

describe('Settings page', () => {
    // AI 鑰匙的說明要講全後端擋掉的三種標籤操作(決策 21vsz-1 第 9 點;後端 TagPolicy / RestrictAiKey 守實際的擋)
    it('the AI key description says a key cannot rename, delete or make tags private', () => {
        expect(en['settings.ai_keys.description']).toMatch(/add new tags/)
        ;['rename', 'delete', 'private'].forEach(word => expect(en['settings.ai_keys.description']).toContain(word))
        ;['新增標籤', '改名', '刪除', '切換私人'].forEach(word => expect(zhTW['settings.ai_keys.description']).toContain(word))
    })

    it('has four sections: passkeys, AI keys, drafts awaiting review and tag management', () => {
        renderSettings()

        expect(region(en['settings.tags.title'])).toBeInTheDocument()

        expect(screen.getByRole('heading', {level: 1, name: en['settings.title']})).toBeInTheDocument()
        expect(region(en['passkeys.title'])).toBeInTheDocument()
        expect(region(en['settings.ai_keys.title'])).toBeInTheDocument()
        expect(region(en['settings.drafts.title'])).toBeInTheDocument()
    })

    it('lists only drafts, each linking to its article page', async () => {
        renderSettings()
        const section = region(en['settings.drafts.title'])

        const one = await within(section).findByRole('link', {name: /AI draft one/})
        expect(one).toHaveAttribute('href', '/single-post?post_id=70')
        expect(within(section).getByRole('link', {name: /AI draft two/})).toHaveAttribute('href', '/single-post?post_id=71')
        expect(within(section).getAllByRole('link')).toHaveLength(2)
    })

    it('shows the plain text of a new key once, and a reload lists keys without any plain text', async () => {
        const {unmount} = renderSettings()
        const section = region(en['settings.ai_keys.title'])
        await within(section).findByText('old key')

        fireEvent.change(within(section).getByLabelText(en['settings.ai_keys.name_label']), {target: {value: 'claude'}})
        fireEvent.click(within(section).getByRole('button', {name: en['settings.ai_keys.create_button']}))

        expect(await within(section).findByTestId('ai-key-plain-text')).toHaveTextContent('2|secret-plain-text')
        expect(within(section).getByText(en['settings.ai_keys.shown_once'])).toBeInTheDocument()
        expect(await within(section).findByText('claude')).toBeInTheDocument()

        unmount()
        renderSettings()
        const reloaded = region(en['settings.ai_keys.title'])
        expect(await within(reloaded).findByText('claude')).toBeInTheDocument()
        expect(within(reloaded).queryByTestId('ai-key-plain-text')).not.toBeInTheDocument()
        expect(document.body.textContent).not.toContain('secret-plain-text')
    })

    it('revokes a key after confirming', async () => {
        renderSettings()
        const section = region(en['settings.ai_keys.title'])
        await within(section).findByText('old key')

        fireEvent.click(within(section).getByRole('button', {name: en['settings.ai_keys.revoke_button']}))
        const dialog = await screen.findByRole('dialog')
        fireEvent.click(within(dialog).getByRole('button', {name: en['settings.ai_keys.revoke_button']}))

        await waitFor(() => expect(revoked).toHaveBeenCalledWith(1))
        await waitFor(() => expect(within(section).queryByText('old key')).not.toBeInTheDocument())
    })
})
