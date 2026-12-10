import React from "react";

const LABEL_TEXT_CLASS = "text-sm font-medium text-gray-700"

export default function PostFormField({label, children}) {
    return (
        <label className="flex min-w-0 flex-col gap-1">
            <span className={LABEL_TEXT_CLASS}>{label}</span>
            {children}
        </label>
    )
}

export function PostFormFieldGroup({label, children, className = ""}) {
    return (
        <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
            <span className={LABEL_TEXT_CLASS} aria-hidden="true">{label}</span>
            {children}
        </div>
    )
}
