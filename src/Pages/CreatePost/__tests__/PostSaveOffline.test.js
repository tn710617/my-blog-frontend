import React from 'react'
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import {onlineManager, QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {IntlProvider} from 'react-intl'
import {MemoryRouter, Route, Routes} from 'react-router'
import {http, HttpResponse} from 'msw'
import {vi} from 'vitest'
import {server} from '../../../mocks/server'
import en from '../../../locales/en.json'
import {useEditPostFormStore, usePostFormStore} from '../../../stores'
import CreatePost from '../index'
import EditPost from '../../EditPost'

vi.mock('../../../Components/MarkdownEditor', () => ({
    default: (props) => <textarea data-testid="mock-editor" value={props.value || ''}
                                  onChange={(e) => props.onChange(e.target.value)}/>,
}))

let saveRequests

beforeEach(() => {
    localStorage.clear()
    usePostFormStore.getState().clearForm()
    useEditPostFormStore.setState({forms: {}})
    saveRequests = 0
    const failSave = () => {
        saveRequests += 1
        return HttpResponse.error()
    }
    server.use(
        http.get('*/categories', () => HttpResponse.json({data: [{id: 2, category_name: 'Coding'}]})),
        http.get('*/tags', () => HttpResponse.json({data: []})),
        http.get('*/posts/487', () => HttpResponse.json({
            data: {
                id: 487, post_title: 'Hello', post_content: 'twelve chars', category_id: 2, is_public: true,
                locale: 'en', created_at: '2026-11-20T10:00:00Z', tags: [],
            },
        })),
        http.post('*/posts', failSave),
        http.put('*/posts/487', failSave),
    )
})
afterEach(() => onlineManager.setOnline(true))

const PAGES = {
    create: ['/create-post', <CreatePost/>],
    edit: ['/edit-post?post_id=487', <EditPost/>],
}

describe.each([['create'], ['edit']])('瀏覽器離線時按存檔(%s)', (page) => {
    it('馬上講沒存成功、存檔鈕可再按;恢復連線時不自己補送,再按才送', async () => {
        const [path, element] = PAGES[page]
        const queryClient = new QueryClient({defaultOptions: {queries: {retry: false}, mutations: {retry: false}}})
        render(
            <IntlProvider locale="en" messages={en}>
                <QueryClientProvider client={queryClient}>
                    <MemoryRouter initialEntries={[path]}>
                        <Routes>
                            <Route path={path.split('?')[0]} element={element}/>
                        </Routes>
                    </MemoryRouter>
                </QueryClientProvider>
            </IntlProvider>
        )
        if (page === 'edit') await screen.findByDisplayValue('Hello')
        fireEvent.change(screen.getByLabelText(en['store_post.post_title.label']), {target: {value: 'My Post'}})
        fireEvent.change(screen.getByTestId('mock-editor'), {target: {value: 'Body text'}})
        const saveButton = () => within(screen.getByTestId('post-form-actions')).getByRole('button', {name: en['store_post.save_button']})

        onlineManager.setOnline(false)
        fireEvent.click(saveButton())
        expect(await within(screen.getByTestId('post-form-actions')).findByRole('alert'))
            .toHaveTextContent(en['post_form.save_failed.network'])
        expect(saveButton()).toBeEnabled()
        expect(saveRequests).toBe(1)

        onlineManager.setOnline(true)
        await new Promise(resolve => setTimeout(resolve, 50))
        expect(saveRequests).toBe(1)

        fireEvent.click(saveButton())
        await waitFor(() => expect(saveRequests).toBe(2))
    })
})
