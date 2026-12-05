import Nav from "./Nav";
import {Outlet} from "react-router";
import {Suspense} from "react";
import Footer from "./Footer";
import {Toaster} from "react-hot-toast";
import LoginModal from "./LoginModal";
import CheckLogin from "./CheckLogin";
import Spinner from "./Spinner";

// 各頁是點進去才載入的(App.jsx);載入那一下只有內容區顯示轉圈,導覽列與頁尾不動
// (守它的是 __tests__/LayoutPageLoading.test.js)。
function PageLoading() {
    return (
        <div className={"flex justify-center items-center min-h-[50vh]"} data-testid={"page-loading"}>
            <Spinner className={"w-8 h-8 text-indigo-600"}/>
        </div>
    )
}

// 外殼高度用 100dvh:手機網址列伸縮時不被切到;手機寬底部留出底部五格導覽的高度(決策 23vsz-1 第 3 點,
// 導覽在 Nav/MainNavLinks.jsx,1024px 起改排在上方、這段留白也拿掉)。
export default function Layout() {
    return (
        <div
            className={"min-h-[100dvh] relative flex flex-col justify-between pb-[calc(56px+env(safe-area-inset-bottom))] lg:pb-0 selection:bg-green-300 selection:text-green-900"}>
            <div>
                <Nav/>
                <Suspense fallback={<PageLoading/>}>
                    <Outlet/>
                </Suspense>
            </div>
            <Footer/>
            <Toaster/>
            <CheckLogin/>
            <LoginModal/>
        </div>
    )

}
