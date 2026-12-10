import React from "react";
import {MdErrorOutline} from "react-icons/md";

const LABEL_TEXT_CLASS = "text-sm font-medium text-gray-700"

export default function PostFormField({label, children, error = null, errorId, testId}) {
    return (
        <div className="flex min-w-0 flex-col gap-1" data-testid={testId}>
            <label className="flex min-w-0 flex-col gap-1">
                <span className={LABEL_TEXT_CLASS}>{label}</span>
                {children}
            </label>
            {error && <p id={errorId} className="flex items-start gap-1 text-sm text-red-700">
                <MdErrorOutline className="mt-0.5 shrink-0" aria-hidden="true"/>
                <span>{error}</span>
            </p>}
        </div>
    )
}

export function PostFormFieldGroup({label, children, className = "", testId}) {
    return (
        <div className={`flex min-w-0 flex-col gap-1 ${className}`} data-testid={testId}>
            <span className={LABEL_TEXT_CLASS} aria-hidden="true">{label}</span>
            {children}
        </div>
    )
}
