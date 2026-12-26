import './App.css';
import {lazy} from "react";
import {Navigate, Route, Routes} from "react-router";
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
const ChooseDemo = lazy(() => import("./Pages/Demo/Choose"));
const AgentAllDemo = lazy(() => import("./Pages/Demo/AgentAll"));
const FortVaxDemo = lazy(() => import("./Pages/Demo/FortVax"));
const DispatchFlowDemo = lazy(() => import("./Pages/Demo/DispatchFlow"));
const MotionDetector = lazy(() => import("./Pages/MotionDetector"));
const Settings = lazy(() => import("./Pages/Settings"));
const Timeline = lazy(() => import("./Pages/Timeline"));

function App() {
    return (
        <Routes>
            <Route element={<Layout/>}>
                <Route path={"/"} element={<Posts/>}/>
                <Route path={"/about"} element={<About/>}/>
                <Route path={"/timeline"} element={<Timeline/>}/>
                <Route path={"/travel-pins-new"} element={<TravelPinsNew/>}/>
                <Route path={"/demo/css-position"} element={<PositionDemoPage/>}/>
                {/* 作品集 demo(決策 31ve4-1 第 5 點):一張一條路由,版型共用 src/Pages/Demo/FlowDemo */}
                <Route path={"/demo/choose"} element={<ChooseDemo/>}/>
                <Route path={"/demo/agent-all"} element={<AgentAllDemo/>}/>
                <Route path={"/demo/fortvax"} element={<FortVaxDemo/>}/>
                <Route path={"/demo/dispatch-flow"} element={<DispatchFlowDemo/>}/>
                <Route element={<ProtectedRoute/>}>
                    <Route path={"/motion-detector"} element={<MotionDetector/>}/>
                    <Route path={"/create-post"} element={<CreatePost/>}/>
                    <Route path={"/edit-post"} element={<EditPost/>}/>
                    <Route path={"/settings"} element={<Settings/>}/>
                    {/* passkey 管理票 18 起收進後台設定頁(決策 18-1 第 6 點);舊網址轉過去 */}
                    <Route path={"/passkeys"} element={<Navigate to={"/settings"} replace/>}/>
                </Route>
                <Route path={"/single-post"} element={<SinglePost/>}/>
                <Route path="*" element={<NotFound/>}/>
            </Route>
        </Routes>
    );
}

export default App;
