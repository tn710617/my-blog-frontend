import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {useCloseShareLink, useCreateShareLink, useShareLink} from '../../../../APIs/travel-share-links';
import {copyTextToClipboard, generateShareUrl} from '../../utils/urlUtils';
import {DANGER, PRIMARY, QUIET} from '../List/listClass';

// 非公開連結的產生、複製、關掉(決策 24vsz-1 第 19 點),地圖點內容與旅程的顯示區共用。
// 有連結時一直顯示「目前有一個分享連結」與那串網址,管理者隨時看得出它正被分享,一步就能關掉。
// kind 是 'pin' 或 'trip'。
const ShareLinkControls = ({kind, id}) => {
    const intl = useIntl();
    const t = (key) => intl.formatMessage({id: `travel_pins.share.${key}`});
    const {data: link, isLoading, isError} = useShareLink(kind, id);
    const create = useCreateShareLink(kind, id);
    const close = useCloseShareLink(kind, id);
    const [copied, setCopied] = useState(null);
    const copiedTimer = useRef(null);
    useEffect(() => () => clearTimeout(copiedTimer.current), []);

    const url = link?.token ? generateShareUrl(link.token) : null;
    const busy = create.isPending || close.isPending;

    const onCopy = async () => {
        const {success} = await copyTextToClipboard(url);
        setCopied(success ? 'done' : 'failed');
        clearTimeout(copiedTimer.current);
        copiedTimer.current = setTimeout(() => setCopied(null), 1500);
    };

    return (
        <section data-testid={`share-link-${kind}-${id}`} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <span aria-hidden="true">🔗</span>
                {t('title')}
            </h4>

            {isLoading && <p className="text-sm text-slate-500">{t('loading')}</p>}
            {isError && <p role="alert" className="text-sm text-red-700">{t('load_error')}</p>}

            {!isLoading && !isError && !url && (
                <>
                    <p className="text-sm text-slate-600">{t(`hint_${kind}`)}</p>
                    <button type="button" onClick={() => create.mutate()} disabled={busy} className={PRIMARY}>
                        {t('create')}
                    </button>
                </>
            )}

            {url && (
                <>
                    <p data-testid="share-link-active" className="text-sm font-medium text-emerald-800">
                        <span aria-hidden="true">● </span>{t(`active_${kind}`)}
                    </p>
                    <input
                        type="text"
                        readOnly
                        value={url}
                        aria-label={t('url_label')}
                        onFocus={(e) => e.target.select()}
                        className="block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-800 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
                    />
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={onCopy} disabled={busy} className={`${QUIET} border border-slate-300 bg-white`}>
                            {copied === 'done' ? t('copied') : t('copy')}
                        </button>
                        <button type="button" onClick={() => close.mutate()} disabled={busy} className={`${DANGER} border border-red-200 bg-white`}>
                            {t('close')}
                        </button>
                    </div>
                    {copied === 'failed' && <p role="alert" className="text-xs text-red-700">{t('copy_failed')}</p>}
                    <p className="text-xs text-slate-500">{t('close_hint')}</p>
                </>
            )}
        </section>
    );
};

export default ShareLinkControls;
