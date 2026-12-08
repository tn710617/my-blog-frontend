import React, {useId, useState} from 'react';
import {useIntl} from 'react-intl';
import {usePostPicker} from '../../../../APIs/posts';
import {useDebounce} from '../../../../hooks/useDebounce';
import {MAX_POSTS} from '../../utils/travelLinks';
import {FOCUS, HEADING, ICON_BUTTON, INPUT} from './linkClass';
import UnpublishedBadge from './UnpublishedBadge';

// 連文章(決策 24vsz-1 第 14 點):打文章標題的幾個字,從符合的文章挑,存的是後端給的文章編號、不是貼上的網址;加到五篇、可移除。
// value 是照先後排的 [{id, title, locale, is_unpublished?}],送出時只送編號。
const PostLinksField = ({value, onChange}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const inputId = useId();
    const [text, setText] = useState('');
    const search = useDebounce(text, 300);
    const full = value.length >= MAX_POSTS;
    const {data: found = [], isFetching, isSuccess, isError} = usePostPicker(full ? '' : search);
    const linkedIds = new Set(value.map((post) => post.id));
    const results = found.filter((post) => !linkedIds.has(post.id));
    const showResults = !full && search.trim().length > 0 && text.trim().length > 0;

    const pick = (post) => {
        if (full) return;
        onChange([...value, post]);
        setText('');
    };

    return (
        <div className="space-y-3" data-testid="post-links-field">
            <label htmlFor={inputId} className={HEADING}>
                <span className="w-6 h-6 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">📰</span>
                <span>{t('travel_pins.links.posts_label')}</span>
            </label>
            {value.length > 0 && (
                <ol className="space-y-2">
                    {value.map((post) => (
                        <li key={post.id} data-testid="post-link-row" className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1 pl-3 pr-1">
                            <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{post.title}</span>
                            {post.is_unpublished && <UnpublishedBadge/>}
                            <button type="button" onClick={() => onChange(value.filter((p) => p.id !== post.id))}
                                    aria-label={t('travel_pins.links.remove')} className={ICON_BUTTON}>✕</button>
                        </li>
                    ))}
                </ol>
            )}
            <input
                id={inputId}
                type="search"
                inputMode="search"
                value={text}
                disabled={full}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') event.preventDefault();
                }}
                placeholder={t('travel_pins.links.post_search_placeholder')}
                className={`${INPUT} w-full`}
                style={{fontSize: '16px'}}
            />
            {full && <p className="text-sm text-slate-600">{t('travel_pins.links.post_limit')}</p>}
            {showResults && (
                <div aria-live="polite">
                    {isFetching && results.length === 0 && <p className="text-sm text-slate-500">{t('travel_pins.links.post_searching')}</p>}
                    {!isFetching && isSuccess && results.length === 0 && <p className="text-sm text-slate-500">{t('travel_pins.links.post_no_results')}</p>}
                    {!isFetching && isError && <p role="alert" className="text-sm text-red-600">{t('travel_pins.links.post_search_error')}</p>}
                    {results.length > 0 && (
                        <ul className="max-h-60 space-y-1 overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white p-1">
                            {results.map((post) => (
                                <li key={post.id}>
                                    <button type="button" data-testid="post-search-result" onClick={() => pick(post)}
                                            className={`flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-slate-800 transition-colors select-none hover:bg-slate-100 active:bg-slate-200 ${FOCUS}`}>
                                        <span className="min-w-0 flex-1 truncate">{post.title}</span>
                                        <span className="shrink-0 text-xs text-slate-500">{post.locale}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default PostLinksField;
