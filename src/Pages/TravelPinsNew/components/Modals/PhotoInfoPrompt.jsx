import React from 'react';
import {useIntl} from 'react-intl';

// 位置相差不到約 50 公尺當成同一個地方,不必問
const SAME_PLACE_DEGREES = 0.0005;

/**
 * 照片讀到的拍攝地點 / 日期與表單上現在的是否不同(決策 24vsz-1 第 10 點:「讀到而且不同」才問)。
 */
export function photoDiffers(info, {coordinates, visitedAt}) {
    if (!info) return false;
    const placeDiffers = info.latitude != null && (
        !coordinates
        || Math.abs(coordinates[1] - info.latitude) > SAME_PLACE_DEGREES
        || Math.abs(coordinates[0] - info.longitude) > SAME_PLACE_DEGREES
    );
    const dateDiffers = info.takenDate != null && info.takenDate !== visitedAt;
    return placeDiffers || dateDiffers;
}

const BUTTON = "min-h-[44px] px-4 rounded-lg text-sm font-semibold select-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

/**
 * 「這張照片是 4/3 在清水寺附近拍的,要用這個位置和日期嗎?」一行提示,按「用」才套用(決策 24vsz-1 第 10 點)。
 * 地名查不到時改講「帶有拍攝位置」;只讀到其中一樣時只問那一樣。
 */
const PhotoInfoPrompt = ({suggestion, onApply, onDismiss}) => {
    const intl = useIntl();
    const hasPlace = suggestion.latitude != null;
    const hasDate = suggestion.takenDate != null;
    const date = hasDate
        ? intl.formatDate(new Date(`${suggestion.takenDate}T00:00:00`), {month: 'numeric', day: 'numeric'})
        : null;
    const key = hasPlace && hasDate
        ? (suggestion.place ? 'travel_pins.photo_info.place_and_date' : 'travel_pins.photo_info.location_and_date')
        : hasPlace
            ? (suggestion.place ? 'travel_pins.photo_info.place_only' : 'travel_pins.photo_info.location_only')
            : 'travel_pins.photo_info.date_only';

    return (
        <div data-testid="photo-info-prompt" role="status"
             className="flex flex-col gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-3 text-sm text-sky-900 sm:flex-row sm:items-center">
            <span className="flex flex-1 items-start gap-2">
                <span aria-hidden="true">🗺️</span>
                <span>{intl.formatMessage({id: key}, {date, place: suggestion.place})}</span>
            </span>
            <span className="flex shrink-0 gap-2">
                <button type="button" onClick={onDismiss}
                        className={`${BUTTON} border border-sky-300 bg-white text-sky-800 hover:bg-sky-100 active:bg-sky-200`}>
                    {intl.formatMessage({id: 'travel_pins.photo_info.dismiss'})}
                </button>
                <button type="button" onClick={onApply}
                        className={`${BUTTON} bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800`}>
                    {intl.formatMessage({id: 'travel_pins.photo_info.apply'})}
                </button>
            </span>
        </div>
    );
};

export default PhotoInfoPrompt;
