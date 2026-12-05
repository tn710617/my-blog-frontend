import React from "react";

// 表格比畫面寬時在自己的外框裡左右捲,不撐出畫面(票 34vsz)。
// 外框用 style 而不用 class:它是 .markdown 的直接子元素,src/index.css 的 all: revert 會蓋掉 class。
export default function TableComponent(props) {
    return (
        <div style={{overflowX: "auto", maxWidth: "100%"}} data-testid={"table-scroll"}>
            <table
                style={{borderCollapse: "separate", borderSpacing: "0"}}>{props.children}</table>
        </div>
    )

}