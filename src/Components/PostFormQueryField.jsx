import React, {useEffect, useState} from "react";
import {useIntl} from "react-intl";
import {MdErrorOutline} from "react-icons/md";
import {PostFormFieldGroup} from "./PostFormField";

const PLACEHOLDER_DELAY_MS = 300

export function FieldPlaceholder({label, style, className = ""}) {
    const intl = useIntl()
    const [visible, setVisible] = useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), PLACEHOLDER_DELAY_MS)
        return () => clearTimeout(timer)
    }, [])
    return (
        <div role="status" className={className}>
            <span className="sr-only">{intl.formatMessage({id: "post_form.loading"}, {field: label})}</span>
            <div data-testid="post-form-field-placeholder" aria-hidden="true" style={style}
                 className={`h-12 w-full rounded-md bg-gray-200 ${visible ? "animate-pulse" : ""}`}/>
        </div>
    )
}

export default function PostFormQueryField({query, label, errorMessageId, className = "", children}) {
    if (query?.isPending) {
        return <PostFormFieldGroup label={label} className={className}><FieldPlaceholder label={label}/></PostFormFieldGroup>
    }
    if (query?.isError) {
        return <PostFormFieldGroup label={label} className={className}>
            <FieldLoadError onRetry={() => query.refetch?.()} errorMessageId={errorMessageId}/>
        </PostFormFieldGroup>
    }
    return children
}

export function FieldLoadError({errorMessageId, onRetry, role}) {
    const intl = useIntl()
    return (
        <div className="flex min-h-12 items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-1">
            <span role={role} className="flex items-start gap-1 text-sm text-red-700">
                <MdErrorOutline className="mt-0.5 shrink-0" aria-hidden="true"/>
                {intl.formatMessage({id: errorMessageId})}
            </span>
            <button type="button" onClick={onRetry}
                    className="flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold text-red-700 select-none hover:bg-red-100 active:bg-red-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600">
                {intl.formatMessage({id: "post_form.retry"})}
            </button>
        </div>
    )
}
