import React, {useState} from "react";
import dayjs from "dayjs";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import {RiRobot2Line} from "react-icons/ri";
import Modal from "../../Components/Modal";
import Spinner from "../../Components/Spinner";
import {useAiKeys, useCreateAiKey, useRevokeAiKey} from "../../APIs/aiKeys";

const formatTime = (value) => value ? dayjs(value).format('YYYY-MM-DD HH:mm') : null

// AI 鑰匙(決策 18-1 第 6 點):產生後只顯示一次明文、列表(不含明文)、撤銷。
// 明文只放在這個元件的 state 裡;離開或重新載入頁面就沒了,列表也拿不到它。
export default function AiKeys() {
    const intl = useIntl()
    const aiKeys = useAiKeys()
    const createAiKey = useCreateAiKey()
    const revokeAiKey = useRevokeAiKey()
    const [name, setName] = useState("")
    const [created, setCreated] = useState(null)
    const [pendingRevoke, setPendingRevoke] = useState(null)

    const list = aiKeys.data ?? []

    const handleCreate = async (event) => {
        event.preventDefault()
        try {
            const key = await createAiKey.mutateAsync(name.trim() || undefined)
            setCreated(key)
            setName("")
        } catch (e) {
            toast.error(intl.formatMessage({id: 'settings.ai_keys.action_failed'}))
        }
    }

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(created.plain_text_token)
            toast.success(intl.formatMessage({id: 'settings.ai_keys.copied'}))
        } catch (e) {
            toast.error(intl.formatMessage({id: 'settings.ai_keys.copy_failed'}))
        }
    }

    const reallyRevoke = async (key) => {
        try {
            await revokeAiKey.mutateAsync(key.id)
            if (created?.id === key.id) setCreated(null)
            toast.success(intl.formatMessage({id: 'settings.ai_keys.revoked'}))
        } catch (e) {
            toast.error(intl.formatMessage({id: 'settings.ai_keys.action_failed'}))
        } finally {
            setPendingRevoke(null)
        }
    }

    return (
        <section id="ai-keys" aria-labelledby="settings-ai-keys-title" className="rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-center gap-2 border-b-2 border-black pb-4">
                <RiRobot2Line className="text-2xl text-indigo-600" aria-hidden="true"/>
                <h2 id="settings-ai-keys-title" className="text-xl font-semibold">{intl.formatMessage({id: 'settings.ai_keys.title'})}</h2>
            </div>
            <p className="mt-4 text-sm text-gray-600">{intl.formatMessage({id: 'settings.ai_keys.description'})}</p>

            <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="ai-key-name">{intl.formatMessage({id: 'settings.ai_keys.name_label'})}</label>
                <input id="ai-key-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)}
                       placeholder={intl.formatMessage({id: 'settings.ai_keys.name_placeholder'})}
                       className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:max-w-xs"/>
                <button type="submit" disabled={createAiKey.isPending}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-gray-100 transition-colors duration-500 hover:bg-blue-500 disabled:opacity-70">
                    {createAiKey.isPending ? <Spinner/> : intl.formatMessage({id: 'settings.ai_keys.create_button'})}
                </button>
            </form>

            {created &&
                <div role="status" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-800">{intl.formatMessage({id: 'settings.ai_keys.shown_once'})}</p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <code data-testid="ai-key-plain-text"
                              className="block min-w-0 flex-1 break-all rounded bg-white px-3 py-2 font-mono text-sm text-gray-900 border">
                            {created.plain_text_token}
                        </code>
                        <div className="flex gap-2">
                            <button type="button" onClick={handleCopy}
                                    className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-500">
                                {intl.formatMessage({id: 'settings.ai_keys.copy_button'})}
                            </button>
                            <button type="button" onClick={() => setCreated(null)}
                                    className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-200">
                                {intl.formatMessage({id: 'settings.ai_keys.dismiss_button'})}
                            </button>
                        </div>
                    </div>
                </div>}

            {aiKeys.isLoading && <p className="mt-6 text-gray-500">{intl.formatMessage({id: 'settings.loading'})}</p>}
            {aiKeys.isError && <p className="mt-6 text-red-600">{intl.formatMessage({id: 'settings.load_failed'})}</p>}
            {aiKeys.isSuccess && list.length === 0 &&
                <p className="mt-6 rounded-lg bg-gray-50 p-4 text-center text-gray-500">{intl.formatMessage({id: 'settings.ai_keys.empty'})}</p>}

            {list.length > 0 &&
                <ul className="mt-6 divide-y divide-gray-100">
                    {list.map((key) => (
                        <li key={key.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 flex-1">
                                <span className="font-medium text-gray-900 break-all">{key.name}</span>
                                <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-xs text-gray-500">
                                    <dt>{intl.formatMessage({id: 'passkeys.column.created_at'})}</dt>
                                    <dd>{formatTime(key.created_at)}</dd>
                                    <dt>{intl.formatMessage({id: 'passkeys.column.last_used_at'})}</dt>
                                    <dd>{formatTime(key.last_used_at) ?? intl.formatMessage({id: 'passkeys.never_used'})}</dd>
                                </dl>
                            </div>
                            <button type="button" onClick={() => setPendingRevoke(key)} disabled={revokeAiKey.isPending}
                                    className="self-start rounded-md bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100 sm:self-auto">
                                {intl.formatMessage({id: 'settings.ai_keys.revoke_button'})}
                            </button>
                        </li>
                    ))}
                </ul>}

            <Modal
                open={pendingRevoke !== null}
                type="danger"
                title={intl.formatMessage({id: 'settings.ai_keys.confirm_revoke.title'})}
                body={intl.formatMessage({id: 'settings.ai_keys.confirm_revoke.body'}, {name: pendingRevoke?.name ?? ''})}
                goBackButtonText={intl.formatMessage({id: 'settings.ai_keys.revoke_button'})}
                handleGoBackButtonClick={() => reallyRevoke(pendingRevoke)}
                isLoading={revokeAiKey.isPending}
                secondaryButtonText={intl.formatMessage({id: 'passkeys.cancel_button'})}
                onSecondaryClick={() => setPendingRevoke(null)}
                onHide={() => setPendingRevoke(null)}
            />
        </section>
    )
}
