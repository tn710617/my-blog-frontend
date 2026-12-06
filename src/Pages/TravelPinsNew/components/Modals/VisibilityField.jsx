import React from 'react';
import {useIntl} from 'react-intl';

export const VISIBILITY_PRIVATE = 'private';
export const VISIBILITY_PUBLIC = 'public';

const OPTIONS = [
    {value: VISIBILITY_PRIVATE, icon: '🔒', labelId: 'travel_pins.visibility.private', hintId: 'travel_pins.visibility.private_hint'},
    {value: VISIBILITY_PUBLIC, icon: '🌐', labelId: 'travel_pins.visibility.public', hintId: 'travel_pins.visibility.public_hint'},
];

// 兩格的分段選擇:新點預設只有自己看,要給人看時切一下就好(決策 24vsz-1 第 17 點)。
const VisibilityField = ({value, onChange}) => {
    const intl = useIntl();
    const t = (id) => intl.formatMessage({id});
    const current = OPTIONS.find((o) => o.value === value) || OPTIONS[0];

    return (
        <fieldset className="space-y-3">
            <legend className="flex items-center gap-2 mb-3">
                <span className="w-6 h-6 bg-gradient-to-br from-slate-500 to-slate-700 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">👁</span>
                <span className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.visibility.label')}</span>
            </legend>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                {OPTIONS.map((option) => {
                    const checked = option.value === current.value;
                    return (
                        <label
                            key={option.value}
                            data-testid={`visibility-option-${option.value}`}
                            className={`relative min-h-[44px] flex items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium cursor-pointer select-none transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo-500 ${
                                checked
                                    ? 'bg-white text-slate-900 shadow-sm active:bg-slate-50'
                                    : 'text-slate-600 hover:bg-slate-200 active:bg-slate-300'
                            }`}
                        >
                            <input
                                type="radio"
                                name="travel-pin-visibility"
                                value={option.value}
                                checked={checked}
                                onChange={() => onChange(option.value)}
                                className="sr-only"
                            />
                            <span aria-hidden="true">{option.icon}</span>
                            {t(option.labelId)}
                        </label>
                    );
                })}
            </div>
            <p className="text-xs text-slate-500" aria-live="polite">{t(current.hintId)}</p>
        </fieldset>
    );
};

export default VisibilityField;
