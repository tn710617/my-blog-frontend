import React from "react";
import {BsMedium} from "react-icons/bs";

export default function MediumLinkComponent() {
    const url = import.meta.env.VITE_MEDIUM_URL

    if (url === undefined) {
        return null
    }

    return (
        <a href={url} aria-label={"Medium"}><BsMedium className={"cursor-pointer"}/></a>
    )
}
