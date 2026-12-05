import React from "react";

export default function Page({page, handleClick}) {
    return (
        <button
            className="relative w-[40px] inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 active:bg-gray-100 focus:z-20 focus:outline-offset-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 justify-center"
            onClick={() => handleClick(page)}
            value={page}
        >
            {page}
        </button>
    )
}