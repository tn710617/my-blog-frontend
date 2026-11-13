import './App.css';
import {lazy} from "react";
import {Route, Routes} from "react-router";
import Layout from "./Components/Layout";
import ProtectedRoute from "./Components/ProtectedRoute";
import NotFound from "./Components/NotFound";

// 各頁各自載入(決策 17-1 第 3 點,票 12):點進哪一頁才下載那一頁的程式。
// 載入中的畫面在 Layout 的 Suspense(導覽列與頁尾留著,只有內容區顯示載入中)。
const Posts = lazy(() => import("./Pages/Posts"));
const SinglePost = lazy(() => import("./Pages/SinglePost"));
const CreatePost = lazy(() => import("./Pages/CreatePost"));
const EditPost = lazy(() => import("./Pages/EditPost"));
const About = lazy(() => import("./Pages/About"));
const TravelPinsNew = lazy(() => import("./Pages/TravelPinsNew"));
const PositionDemoPage = lazy(() => import("./Pages/Demo/PositionDemo"));
const MotionDetector = lazy(() => import("./Pages/MotionDetector"));
const Passkeys = lazy(() => import("./Pages/Passkeys"));

function App() {
    return (
        <Routes>
            <Route element={<Layout/>}>
                <Route path={"/"} element={<Posts/>}/>
                <Route path={"/about"} element={<About/>}/>
                <Route path={"/travel-pins-new"} element={<TravelPinsNew/>}/>
                <Route path={"/demo/css-position"} element={<PositionDemoPage/>}/>
                <Route element={<ProtectedRoute/>}>
                    <Route path={"/motion-detector"} element={<MotionDetector/>}/>
                    <Route path={"/create-post"} element={<CreatePost/>}/>
                    <Route path={"/edit-post"} element={<EditPost/>}/>
                    <Route path={"/passkeys"} element={<Passkeys/>}/>
                </Route>
                <Route path={"/single-post"} element={<SinglePost/>}/>
                <Route path="*" element={<NotFound/>}/>
            </Route>
        </Routes>
    );
}

export default App;
