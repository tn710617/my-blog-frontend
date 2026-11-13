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

export default function Layout() {
    return (
        <div
            className={"h-screen relative flex flex-col justify-between selection:bg-green-300 selection:text-green-900"}>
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
