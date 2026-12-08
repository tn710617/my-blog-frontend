import React from 'react';
import {useIntl} from 'react-intl';
import {Link} from 'react-router';
import {useSheetNavigate} from '../../../../hooks/useBackToClose';
import {postUrl} from '../../utils/travelLinks';
import {FOCUS, HEADING} from './linkClass';
import UnpublishedBadge from './UnpublishedBadge';

// 「相關文章」(決策 24vsz-1 第 14 點):連到的文章標題,點了打開那篇;一篇都沒有時整區不出現。
// 訪客拿到的只有公開的文章(後端過濾);管理者看到的未公開文章旁有標示。
// 這一區也畫在底部面板裡,換頁走 useSheetNavigate:面板那一筆歷史紀錄被文章頁取代,上一頁回到地圖頁。
const RelatedTravelPosts = ({posts}) => {
    const intl = useIntl();
    const navigateFromSheet = useSheetNavigate();

    if (!posts?.length) return null;

    const onClick = (event, to) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        navigateFromSheet(to);
    };

    return (
        <section className="space-y-2" data-testid="travel-related-posts">
            <h4 className={HEADING}>
                <span className="text-base" aria-hidden="true">📰</span>
                {intl.formatMessage({id: 'travel_pins.links.related_posts'})}
            </h4>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {posts.map((post) => (
                    <li key={post.id} className="flex items-center gap-2 pr-3">
                        <Link
                            to={postUrl(post.id)}
                            onClick={(event) => onClick(event, postUrl(post.id))}
                            className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-indigo-700 select-none transition-colors hover:bg-indigo-50 hover:text-indigo-900 active:bg-indigo-100 ${FOCUS}`}
                        >
                            <span className="min-w-0 flex-1">{post.title}</span>
                            <span aria-hidden="true" className="text-slate-400">›</span>
                        </Link>
                        {post.is_unpublished && <UnpublishedBadge/>}
                    </li>
                ))}
            </ul>
        </section>
    );
};

export default RelatedTravelPosts;
