import React from "react";

// 文章內的圖捲到附近才下載(決策 19-1 第 10 點,票 20)。
export default function ImgComponent(props) {
    return (
        <img className={"my-2 max-w-full h-auto"} alt={""} {...props} loading="lazy"/>
    )
}
