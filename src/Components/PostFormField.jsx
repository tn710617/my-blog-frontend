import React from "react";

const LABEL_TEXT_CLASS = "text-sm font-medium text-gray-700"

// 寫文章 / 改文章右欄的每一格都帶看得到的欄名(決策 26vsz-1 第 3 點)。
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
