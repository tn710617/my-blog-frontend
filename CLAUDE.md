# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 這是什麼

個人部落格 + 旅遊地圖標記（travel-pins）的前端，是純 client，所有資料來自獨立的 Laravel 後端（見 `../my-blog-backend`）。**Vite 7 + React 19** 單頁應用，套件管理用 **Yarn**，Node `22.18.0`（`.nvmrc`，與 `Dockerfile` 的 node:22 一致；`package.json` engines 要求 `>=20.19.0`，那是 Vite 7 的底線：它的 engines 是 `^20.19.0 || >=22.12.0`）。

> 注意：建置工具是 **Vite，不是 Create React App**；測試是 **Vitest，不是 Jest**。請以 `package.json` 的 scripts 為準。

## 常用指令

```bash
yarn dev               # 開發伺服器（vite --mode development），:3000
yarn build             # 一般 build → 輸出到 build/
yarn build-production  # 正式 build（vite build --mode production）
yarn test              # 跑測試（TZ=UTC vitest run --config vite.config.js，搭配 MSW；時區釘在 UTC，日期斷言才不隨機器時區變）
yarn preview           # 預覽 build 產物
yarn deploy            # 推一版到正式環境；步驟、前置條件、回滾見 scripts/README.md（部署手冊）
```

單一測試檔：`yarn test <path/to/file.test.js>`。

### Docker

`docker-compose.yml` 的 service 名為 `app`（node:22-alpine，port 3000，原始碼掛載做熱重載）。它的 `env_file` 實際載入 **`.env.development`**（內含 `VITE_API_URL=http://localhost/api`）。`host.docker.internal` 只寫在 `.env.docker.template`；若要讓容器連到 host 上的後端，需自行把該 template 複製成 `.env.local` 並改用 `host.docker.internal`。`docker-compose.yml` 雖宣告了 `extra_hosts: host.docker.internal:host-gateway`，但預設啟動仍是 localhost 版。

## 環境變數（皆為 `VITE_` 前綴）

| 變數 | dev (`.env.development`) | production (`.env.production`) | 用途 |
|---|---|---|---|
| `VITE_API_URL` | `http://localhost/api` | `https://blog-api.learn-or-die.com/api` | 後端 API base |
| `VITE_API_VERSION` | `v1` | `v1` | API 版本路由段 |
| `VITE_ENV` | `local` | `production` | 環境識別 |
| `VITE_DOMAIN` | `localhost:3000` | `blog.learn-or-die.com` | 前端網域 |
| `VITE_MAPBOX_TOKEN` | （有值） | （有值） | Mapbox GL token |
| `VITE_WC_PROJECT_ID` | （有值） | （有值） | WalletConnect 專案 ID（無則行動端登入會丟錯） |
| `VITE_CHAIN_ID` | `1` | `1` | 以太坊主網 |
| `VITE_GA_ID` | 空 | `G-…` | Google Analytics |
| `VITE_DEBUG_TRAVEL_PINS` | `1` | — | travel-pins debug |

API 實際 base URL 在 `src/APIs/axios.js` 組成：`${VITE_API_URL}/${VITE_API_VERSION}`（如 `http://localhost/api/v1`）。

## 架構

### 進入點與 Provider 疊層
`src/main.jsx`：`QueryClientProvider`（react-query，預設 `retry:false`）→ `BrowserRouter`（React Router v7，啟用 future flags）→ `SetLocale`（react-intl `IntlProvider`）→ `App`。DEV 下掛 `ReactQueryDevtools`。

### 路由（`src/App.jsx`）
所有頁面巢狀在 `Layout` 下：

- 公開：`/`（Posts 首頁）、`/about`、`/timeline`（文章年表頁，票 18）、`/single-post`、`/travel-pins-new`、`/demo/css-position`、`/demo/choose`、`/demo/agent-all`、`/demo/dispatch-flow`、`/demo/fortvax`（作品集 demo，票 66ve4、68ve4、69ve4、70ve4，見下面〈作品集 demo〉）、`*`（找不到頁 `src/Components/NotFound.jsx`）。
- 受保護（包在 `ProtectedRoute`）：`/create-post`、`/edit-post`、`/motion-detector`、`/settings`（後台設定頁，票 18）；舊的 `/passkeys` 轉到 `/settings`。

後台設定頁 `src/Pages/Settings/`(決策 18-1 第 5、6 點,票 18;決策 21vsz-1 第 6 點,票 25vsz;決策 31ve4-1 第 13 點,票 65ve4)五區:**待審修訂版**(`PendingRevisions.jsx`,AI 鑰匙替公開文章送的修訂;每份一張卡,與目前公開的原文比對 —— `RevisionDiff.jsx`,差異由 `diffSegments.js` 算,英文以字詞、中文以單字為單位,新增的字綠底加底線(`<ins>`)、刪掉的字紅底刪除線(`<del>`);電腦寬(lg 起)原文與修訂左右並排,手機寬併成一欄、新增與刪除標在同一段;沒變的長段落收成一顆「展開」;每張卡「發布」(換進原文)與「丟棄」兩顆,都先跳確認,按了先從清單拿掉、失敗放回並說原因(AI 在你看完後又送了新的一份是 409);清單不做搜尋、後端分頁,用「載入更多」接下一頁)、待審草稿(`PendingDrafts.jsx`,點進文章頁)、**標籤管理**(`TagManagement.jsx`,新增、改名、切換私人、刪除;刪除前顯示掛了幾篇並要確認,同名被擋時顯示撞到哪一個。決策 22vsz-1 第 2~6 點、票 30vsz 起:清單放在限高 `max-h-[60vh]`、框內捲動的區塊裡,頁面不隨標籤數量變長;上方是模糊搜尋與「全部 / 私人 / 沒有文章」三選一(預設全部,可與搜尋並用,只在前端篩);每一列名字旁顯示掛著幾篇,數字是後端給管理者的標籤清單裡的 `post_count`,含草稿與不公開,「沒有文章」就是它等於 0 的)、AI 鑰匙(`AiKeys.jsx`,產生後只顯示一次明文、列表、撤銷)、passkey 管理(`src/Pages/Passkeys/` 那個元件原樣搬進來,行為不變)。導覽列的入口在電腦寬是上方導覽右側的 `src/Components/Nav/SettingsButton.jsx`(取代原本的 passkey 按鈕),手機寬在「我的」面板(`Nav/MePanel.jsx`,見下面〈全站骨架〉),兩處都在有待審的草稿或修訂版時顯示篇數:篇數 = 待審草稿數 + 待審修訂版的 `meta.total`(`SettingsButton.jsx` 的 `usePendingCount`)。草稿 / 發布 / AI 鑰匙 / 修訂版 / 代表作 / 標籤的 API 契約正本在後端 `CLAUDE.md`〈Drafts, publishing, featured posts, timeline filter〉、〈AI keys (draft-only access)〉(修訂版在它底下的〈修訂版〉)與〈Tags〉,這裡不另寫。**標籤只在正式站資料庫裡、由「標籤管理」維護,程式裡不加標籤**(決策 21vsz-1 第 1 點)。寫文章 / 改文章的標籤欄是 `src/Components/TagMultiSelect.jsx`(Headless UI 的 `Combobox` 多選下拉:可多選、打字篩選,打一個不存在的名字多一個「建立」選項、當場建好並掛上),由 `src/Pages/CreatePost/__tests__/TagField.test.js` 用真的元件守。**標籤管理的搜尋與標籤欄的打字篩選共用 `src/Components/tagMatch.js` 的 `matchTags`**(決策 22vsz-1 第 3、5、7 點,票 30vsz):不分大小寫、只比對顯示的名字,打的字照順序出現就算中(`lrvl` 中 Laravel),連在一起比中的排在跳著比中的前面,同一級與沒打字時照名字排,不容錯字;規則由 `src/Components/__tests__/tagMatch.test.js` 守,那個檔也守兩處都從這一份 import。標籤欄只換了比對,不顯示篇數、沒有篩選。文章頁對草稿顯示「草稿」標記、選單多一顆「發布」(`src/Pages/SinglePost/PublishButton.jsx`);新增與編輯頁的公開狀態三選一(`src/Components/IsPublicSelect.jsx`:公開 / 不公開 / 草稿)、多一個「代表作」勾選(`IsFeaturedCheckbox.jsx`)。守它們的是 `src/Pages/Settings/__tests__/Settings.test.js`、`src/Pages/Settings/__tests__/PendingRevisions.test.js`、`src/Pages/Settings/__tests__/diffSegments.test.js`、`src/Pages/Settings/__tests__/TagManagement.test.js`、`src/Components/Nav/Nav.test.js`、`src/Pages/SinglePost/__tests__/PublishDraft.test.js`、`src/Components/__tests__/PostStatusAndFeatured.test.js`。

文章年表頁 `src/Pages/Timeline/`(決策 18-1 第 4 點):依年分段、預設全展開、年份跳轉、每篇一行、每年篇數長條;預設只列程式技術(`CODING_CATEGORY_ID`,`src/APIs/posts.js`),「含生活文」開關登入後才出現;有一張 Laravel 週報小卡(`src/Pages/About/LaravelWeeklyCard.jsx`;中文介面連到 `/?tags=174`,英文介面不連、改說明「中文寫成」,因為依標籤篩的列表只回介面語系的文章、週報全是中文;「關於我」頁首那一格同理)。週報標籤在後台被刪掉時這兩處中英都不顯示:判斷用 `GET v1/tags/174`(不看語言、刪掉的回 404,`useTagExists`),不能用未登入讀者的標籤清單,因為英文介面那份本來就不含週報標籤(決策 21vsz-1 第 14 點)。「關於我」的最近 5 篇與頁首篇數也只算程式技術、中英都列,「看全部文章」連到這一頁。守它的是 `src/Pages/Timeline/__tests__/Timeline.test.js` 與 `src/Pages/About/__tests__/About.test.js`。「關於我」AI 那一條的證據分「開發」「應用」兩半(`aboutData.js` 的 `evidenceGroups`,決策 18-1 第 7 點,票 19),其餘三條是沒有小標的一組;作品集兩張 AI 卡(Agent All、多 AI 協作開發流程)、PGCS 卡與 FortVax 卡的圖是 `public/portfolio/` 底下自己畫的 SVG(同源載入、不放文字、中英共用;決策 18-1 第 7 點、29vsz-1 第 5 點;Agent All 那張決策 34ve4-1 第 12 點起照 demo 開場畫,卡片連到產品總覽 680 / 681;多 AI 協作開發流程那張決策 35ve4-1 第 9 點起照 Dispatch Flow demo 開場畫(人拿手機在線外、生產線、三色機器人、主線),卡片連到總覽 686 / 687;FortVax 那張決策 38ve4-1 第 13 點起照 FortVax demo 開場畫,卡片連到文章 487 / 488),其餘卡片圖在外部相簿。舊的三層收合年表元件(`src/Pages/About/YearlyPostHistory.jsx` 等)2026-11-14 量到已沒有頁面使用,只有 `DateTimeFormattingByLocale.test.js` 還在測它們(票 18 決定先不刪)。

**作品集 demo**(`/demo/<專案名>`,決策 31ve4-1 第 1、4~6、15、16 點與決策 33ve4,票 66ve4;第二張 Agent All 照決策 34ve4,票 68ve4;第三張 Dispatch Flow 照決策 35ve4、36ve4、37ve4,票 69ve4):「關於我」作品卡的導覽式流程示意。**核心是「能用畫面說話就用畫面說話」**(33ve4-1 第 2 點):每個部件是隨步驟變狀態的圖(手機、排隊區、伺服器、資料庫⋯),請求畫成一顆顆在流的小點,正在動的亮、沒用到的變暗縮小;每一步的字只有一句說明,關鍵那幾步多一個亮點框;每個情境先演「這是什麼產品 / 要做什麼」與「會遇到什麼問題」,再演解法。沒有後端、不打任何 API。
- **共用版型 `src/Pages/Demo/FlowDemo/` 只承載不因專案而異的那一層**(33ve4-1 第 3 點):最上方的示意聲明(語系鍵 `demo.layout.disclaimer`,寫在版型、不在劇本)、標題左邊回作品集的「←」(`/about#portfolio`,「關於我」載入後用 `useScrollToHash` 捲到那一區)、情境切換(手機寬一排左右滑的膠囊,選中的那顆自己捲進畫面)、舞台(一張 SVG,電腦寬用橫的 viewBox、照流向左→右,手機寬用直的、上→下;`preserveAspectRatio` 縮放到剩下的高度,手機上整張圖一個畫面放得下、不捲)、說明面板 `StepPanel.jsx`(一句說明、亮點框 `animate-demo-rise`、亮點框下面「讀完整文章」(依介面語言連到那一篇)與第幾步、上一步 / 下一步)、亮暗與流動機制(`parts/Part.jsx` 的 on / dim / hidden、`FlowDots.jsx` 的小點、動畫在 `demoMotion.css`)。**可複用的部件**在 `FlowDemo/parts/`:手機框 `PhoneFrame`、筆電框 `Laptop`、排隊槽 `Queue`、伺服器 `Server`、資料庫 `Database`(道具計數器,可先顯示一個數再換成另一個)、推播塔 `PushTower`、跳出來的一句 `Callout`、部件名 `PartLabel`、一格格被填上的表單 `FormCard`(欄位空白 / 填好 / 閃問號 / 留給人填,每格旁可掛標記)、一張紙或收據 `DocSheet`、一問一答的對話泡泡 `Chat`(同檔的 `fitLines` 依寬度折行,中文照字數、英文照字詞)、可換顏色的 AI 機器人 `AiRobot`(藍 / 橘 / 綠 / 灰;頭上牌子另有 `RobotSign` 可單獨畫,場景要在同一個機器人頭上換牌子時用,決策 35ve4-1 第 8 點、36ve4-1 第 2 點)。**場景專屬的部件**(手機與後台螢幕上畫什麼、各步部件狀態與位置)放在那張 demo 自己的資料夾,例如 `src/Pages/Demo/Choose/`(`GrabScene.jsx`、`ImportScene.jsx`、`chooseProps.jsx`)、`src/Pages/Demo/AgentAll/`(`AgentAllScene.jsx` 一個元件畫三個情境,各步部件狀態在它的 `STATES`;平台、AI 標記、做決定的人、機器人、ERP、說明書等道具在 `agentAllProps.jsx`)、`src/Pages/Demo/DispatchFlow/`(`DispatchFlowScene.jsx` 一個元件畫三個情境,各步部件狀態在它的 `STATES`;生產線、主線、票卡、拿手機的人、工作區的桌子、合併鎖、測試格、指紋、額度與記憶體量表、名額、看門狗等道具在 `dispatchFlowProps.jsx`,這張專屬的動畫在 `dispatchFlowMotion.css`;施工者、審查者頭上寫廠牌,藍 Claude、橘 Codex、綠 Gemini,帳號只在額度那一步,決策 36ve4、37ve4);手機、後台一律畫通用示意,不照真實產品畫面(33ve4-1 第 5 點)。
- **FortVax**(`/demo/fortvax`,票 70ve4,決策 38ve4、40ve4、41ve4、42ve4):四個情境(輪流用 key K1~K6、服務商掛了換一家 F1~F5、新舊版 App 同時能用 V1~V5、正式環境架構 A1 與 A3~A9 共 8 步,無問題格 A2);劇本資料在 `scripts/fortvax.js`,場景在 `FortVax/`(`FortVaxScene.jsx`、`ArchitectureScene.jsx`、`fortvaxProps.jsx`、`fortvaxMotion.css`),開場依交易流向逐段亮起並停在該情境重點。拿手機的人 `PersonWithPhone`、用量表 `UsageGauge`、圍牆 `Wall` 已搬到 `FlowDemo/parts/`,Dispatch Flow 也從那裡使用;冷錢包卡片、key 牌、輪 key 情境裡挑 key 的實作格 `ImplBox`、快取裡的用量帳 `LedgerFrame` / `LedgerRow`、滿與歸零圖示 `StatusBadge`、服務商、版本路、負載平衡、容器、快取、健康檢查小燈、WireGuard 與防火牆、陌生人、區塊鏈放在 `FortVax/`。作品卡圖為 `public/portfolio/fortvax.svg`(不放文字、中英共用),卡片含「看 demo」連 `/demo/fortvax` 與文章連結(487 / 488)。守它的是 `src/Pages/Demo/__tests__/FortVaxDemo.test.js` 與 `src/Pages/About/__tests__/About.test.js`。
- **動態**:開「減少動態效果」(`useReducedMotion.js`)時不畫小點、不掛任何動畫,畫面停在每一步的最後狀態(動畫一律 `fill-mode: both`,狀態不靠動畫才看得到;33ve4-1 第 4 點)。每一步換掉整張 SVG,動畫從頭播;劇本那一步給了 `replayEvery`(秒)就每隔那麼久重頭播一次;Choose 是「一連串照順序發生、播完就停在結果」的那幾步(A3、A6~A10、B4~B6)每 5 秒一次,小點本來就一直循環的步驟不給(需求方 2026-12-22 看樣品與 grill-66ve4 定);Agent All 照同一條,本來就一直在動的 C2、Q3 不給;Dispatch Flow 每一步都是播完停在結果,都給(5~8 秒,看那一步播多久)。
- **網址與瀏覽紀錄**:看哪個情境、第幾步記在網址 `?scenario=<id>&step=<n>`(`FlowDemo/useDemoStep.js`)。切情境是連結、留一筆瀏覽紀錄;上一步 / 下一步只換網址、不留紀錄,上一頁直接離開 demo —— 這是需求方定的刻意例外(33ve4-1 第 11 點)。
- **給螢幕閱讀器**:每一步面板的 `aria-live` 區念「說明 + 畫面」兩句(畫面那句是 sr-only,語系鍵 `<步>.scene`),SVG 的可讀名稱也是畫面那句(33ve4-1 第 13 點)。
- **新增一張 demo 要加三樣,不改版型**:① 劇本資料 `src/Pages/Demo/scripts/<專案名>.js` 與場景元件(照 `scripts/choose.js` 的形狀:`nameId`、依介面語言的 `articlePostIds`、`stage`(`wide` / `tall` 兩種 viewBox 的寬高)、`Scene`(拿到 `{scenario, step, orientation}`,畫 SVG 內容);每個情境 `scenarios[]` 有 `id`、`nameId`、可選的 `taglineId` 與 `steps[]`;每一步有 `id`、`textId`(一句說明)、`sceneId`(給螢幕閱讀器的畫面那一句)、可選的 `highlightId`、可選的 `replayEvery`),字放進 `src/locales/en.json`、`zh-TW.json` 的 `demo.<專案名>.*`;② 路由:`src/Pages/Demo/<專案名>/index.jsx` 一行 `<FlowDemo script={…}/>`,`App.jsx` 加 `/demo/<專案名>`;③ 作品卡的 demo 欄位:`src/Pages/About/portfolioData.json` 中英兩份那張卡加 `"demo": "/demo/<專案名>"`,卡片底部就變成並排實心「看 demo」與文字連結「看完整介紹 →」(`Portfolio.jsx`;沒有這個欄位的卡維持整張一個連結)。
- **內容來源是票務 repo 的 `demo-scripts/<專案名>.md`**(需求方點過頭的劇本:每一步「畫面上看到什麼」、說明一句、亮點框、哪些句子改畫面;決策 31ve4-1 第 7、9、19 點、33ve4-1 第 7 點),不自己發明;成績與規模數字只用文章的,畫面道具數字(剩幾包、排隊幾顆點)可以自編小而整的數(33ve4-1 第 6 點)。劇本或文章改了,劇本資料、場景與語系檔跟著改。守它們的是 `src/Pages/Demo/__tests__/FlowDemo.test.js`(含一份與 Choose 無關的兩情境假劇本、每一步的部件狀態、減少動態、哪幾步重播、瀏覽紀錄、英文介面沒有中文字、場景用到的語系鍵中英都有)、`src/Pages/Demo/__tests__/AgentAllDemo.test.js`(Agent All 三個情境每一步的說明與亮點框逐字照劇本、部件狀態、打卡與 C8 沒有 AI 標記、兩個出口)、`src/Pages/Demo/__tests__/DispatchFlowDemo.test.js`(Dispatch Flow 三個情境每一步的說明與亮點框逐字照劇本、部件狀態、頭上牌子的廠牌與帳號、合併時 A / B 亮暗換手、兩個出口)與 `src/Pages/About/__tests__/About.test.js`(Choose、Agent All、多 AI 協作開發流程與 FortVax 卡有「看 demo」、LearnOrDie Blog 卡沒有)。

動作偵測頁 `src/Pages/MotionDetector/`(票 26vsz):**按滿 3 秒、放開手指那一刻才啟動**,要感測器權限與開聲音(`useAudioGenerator` 的 `unlock`)都在放手的事件處理裡同步發出 —— iPhone 只在使用者手指動作的當下准這兩件;按滿 3 秒時提示字換成「可以放開了」(按鈕正下方與說明字各一行,刻意兩行:手機上按住時說明字可能被擠出畫面),Android 另外震一下;iPhone Safari 沒有 Vibration API(WebKit WONTFIX),不會震,靠那行字(需求方 2026-11-18 拍板,票 26vsz)。停用照舊是按滿 3 秒當下就停。**iPhone 上的 Chrome 不把「按住 3 秒後放開」算成使用者動作**(需求方 2026-11-19 實機量到:放手時要權限出紅字「申請權限失敗：Requesting device motion access requires a user gesture to prompt」),所以放手時要權限若丟出 `NotAllowedError`,啟用鈕上方多一顆「點一下允許感測器」(`useDeviceMotion` 的 `needsUserGesture`);點那一下在點擊處理裡同步要權限、開聲音,只拿權限不啟動,之後照常按滿 3 秒放開(票 27vsz)。回 denied 或其他錯誤照舊只顯示紅字;放手時就要到權限(iPhone Safari,26vsz 上線後需求方實機量到)或根本不必要權限(瀏覽器沒有 `DeviceMotionEvent.requestPermission`,例如 Android)時,也不出現這顆按鈕。長按邏輯在 `hooks/useLongPress.js`(完成只觸發一次、手機點一下後瀏覽器補發的滑鼠事件不理)。守它們的是 `src/Pages/MotionDetector/__tests__/` 底下的測試。「iPhone 承認放手是使用者動作」與「iPhone Chrome 承認點一下」本機 http 量不到,要正式站 https + iPhone 才驗得了(票 26vsz、27vsz〈部署後由需求方驗〉)。

票 28vsz(需求方 2026-11-19 回報 iPhone Safari 啟動後沒聲音)起,聲音的三個可能成因一起修、不先分辨:① **靜音鍵** —— 開聲音時把音效工作階段(`navigator.audioSession`,Safari 17 起有)設成播放型,側邊靜音鍵打開也有聲;沒有這個東西的瀏覽器略過。② **被打斷** —— iPhone 的音效引擎除了「暫停」(`suspended`)還有「被打斷」(`interrupted`:系統權限詢問、來電、鎖螢幕、切 App 都會進),播放前只要不是 `running` 就叫醒。③ **碰一下補叫醒** —— 偵測中,這一頁任何一次觸碰 / 點擊都在那次事件處理裡同步叫醒沒在播放的音效引擎(`useAudioGenerator` 的 `wakeOnTouch`),放手那一下沒叫醒時碰一下畫面就救得回來。另外:**偵測中螢幕保持亮著**(`hooks/useScreenWakeLock.js`,Screen Wake Lock;頁面切到背景時瀏覽器會自己放掉,回到前景再要一次;不支援就照常偵測),否則手機平放床上螢幕自動鎖定後頁面被停掉、不偵測也不出聲;**聲音出問題用紅字顯示在啟用鈕正上方**(「音效載入失敗」一直留著,「第 N 級沒有音檔」「音效播放出錯」下一次播放清掉),看得出是音檔還是手機的問題;**靈敏度記在這支手機的瀏覽器裡**(`hooks/useSensitivity.js`,localStorage 的 `motion-detector-sensitivity`;存不了照常以 100% 運作)。畫面是深色、蓋住導覽列與頁尾的全螢幕(`fixed`、高度 `100dvh`,票 35vsz),手機一屏放下不捲動,只留標題「動作偵測」與標題左邊回首頁的「←」(全螢幕蓋住導覽列,這是頁內唯一的出口;書籤或主畫面捷徑進來的人沒有上一頁,需求方 2026-11-20 拷問定)、強度數字、靈敏度拉桿與百分比與「重置」、啟用鈕與鈕下一行提示、出事才出現的紅字 /「不支援」/「點一下允許感測器」;除錯數字、門檻、±5% 都拿掉了,開發環境的手動播放三級音效照留。守它們的是 `__tests__/MotionDetectorSound.test.js` 與 `__tests__/MotionDetectorPage.test.js`。靜音鍵、被打斷、螢幕保持亮著同樣要正式站 https + iPhone 才驗得了(票 28vsz〈部署後由需求方驗〉)。

分頁標題與頁面說明由各頁呼叫 `src/hooks/usePageMeta.js` 設(票 13),離開那一頁還原成 `index.html` 寫的全站預設;文章頁沒帶文章編號、文章不存在(API 回 404),都顯示找不到頁;訪客開不公開的文章時,後端回 403(不帶內容),`useAxios` 把人導回首頁,不顯示找不到頁(需求方接受,票 13 / 票 17)。守它的是 `src/__tests__/PageMeta.test.js`。

文章列表(`/`,`src/Pages/Posts/`)與單篇文章(`/single-post`,`src/Pages/SinglePost/`)在兩種寬度的版面(決策 23vsz-1 第 2、3、6 點,票 34vsz):
- **文章列表**:整頁最寬 `max-w-7xl` 置中。手機寬一欄,座右銘與熱門標籤排在列表與分頁後面;md 起文章卡片兩欄;lg(1024px)起座右銘與熱門標籤移到右側一欄、跟著捲動(`sticky`),列表回一欄;xl 起列表再變兩欄。欄數只寫在 `PostCard.jsx` 的 `POST_LIST_GRID_CLASS`,載入中的佔位外框用同一份。整張卡片可點,滑鼠移上陰影加深、按下縮一點、Tab 到標題時整張卡片有焦點框。熱門標籤維持小膠囊的外觀,點擊區靠 `after:` 上下外擴湊滿 44px。熱門標籤區(`PopularTags.jsx`)分兩次抓(決策 25vsz-1 第 3 點,票 57vsz):先只要前 10 個(`GET popular-tags`,`useIndexPopularTags`,登入與否都同一組),按「更多」才抓全部標籤(`GET tags`,登入後含私人);網址上選了、但不在前 10 個裡的標籤,用 `useTagsByIds` 逐個 `GET tags/{id}` 補上、排在最前面,不為它抓全部。守它的是 `src/Pages/Posts/__tests__/PopularTagsFetch.test.js`。文章分類列不在這一頁裡,在全站頁首底下(見〈全站骨架〉)。
- **單篇文章**:文章外框最寬 `max-w-3xl` 置中,寬螢幕上內文一行不會橫跨整個畫面。表格(`TableComponent.jsx`)與 mermaid 圖比畫面寬時,在自己的外框裡左右捲;文章裡的圖、影片、內嵌框最寬到畫面寬(`src/index.css`)。這幾處外框用 `style` 不用 class,因為 `.markdown > *` 的 `all: revert` 會蓋掉 class。發布、編輯、刪除三顆的外觀共用 `postActionClass.js`。
- **刪除確認**:`DeleteConfirmationSheet.jsx` 用 `BottomSheet`(手機寬從底部滑上、電腦寬置中,Esc 與返回鍵只關它)。刪除成功回首頁時用 `useSheetNavigate()`,首頁會取代面板那一筆歷史紀錄。測試是 `src/Pages/SinglePost/__tests__/DeleteSheet.test.js`。

文章頁最後的「相關文章」(票 15)在 `src/Pages/SinglePost/RelatedPosts.jsx`,資料來自 `src/APIs/posts.js` 的 `useRelatedPosts`(首頁同一支 `posts?tag_ids[]=…`,後端對多個標籤是「有一個就算」),**照本篇的語系查、不照介面語系**(票 15 拷問拍板:本篇的另一語系譯本因此不會被列進來);只畫在文章頁正常畫面那一支裡。挑法與「不出現」的條件由 `src/Pages/SinglePost/__tests__/RelatedPosts.test.js` 守。

文章內程式碼上色(票 20,決策 19-1 第 9 點)**只載公開文章用得到的語言**,不是整包:清單、怎麼數的、新語言怎麼加,寫在 `src/Pages/SinglePost/syntaxHighlighter.js` 檔頭;清單外的語言照原樣顯示、不上色。`src/Pages/SinglePost/__tests__/PostBodyCode.test.js` 用全語言版產生的快照守「顏色沒變」,並守 src 底下只 import 輕量版與個別語言。文章內的圖帶 `loading="lazy"`(決策 19-1 第 10 點),由 `PostBodyImages.test.js` 守。

各頁都用 `React.lazy` 各自載入(決策 17-1 第 3 點,票 12),載入中由 `Layout` 包在 `Outlet` 外的 `Suspense` 顯示轉圈;地圖、文章編輯器、錢包程式不准被入口那一包靜態 import 到,守門的是 `src/entryImports.test.js`(從 `src/main.jsx` 沿靜態 import 走得到這類套件時它會紅,例如在 `App.jsx` 把頁面改回直接 import、或在 `Layout` / `Nav` 這類每頁都有的元件裡直接 import)。

`ProtectedRoute` 先看 `useAuthStore` 的登入狀態，未登入則導回 `/` 並開登入彈窗。`Layout` 內含 `Nav`、`Outlet`、`Footer`、`Toaster`(react-hot-toast)、`CheckLogin`、`LoginModal`。

### 全站骨架:導覽、頁首、底部面板、加到主畫面(決策 23vsz,票 31vsz)
- **一份導覽、兩種排法**(決策 23vsz-1 第 2、3、5 點):分界是寬度 1024px(Tailwind `lg`,JS 那一側是 `src/hooks/useIsDesktop.js`)。主要導覽五格(文章、時間軸、旅遊地圖、動作偵測、關於)只寫在 `src/Components/Nav/MainNavLinks.jsx`:手機寬排在底部一排(`fixed bottom-0`,`Layout` 底部留出它的高度),電腦寬排在上方導覽。動作偵測未登入也列,點了由 `ProtectedRoute` 開登入小視窗。原本手機專用、右上角展開的那一份導覽已拿掉。
- **頁首**(`Nav/index.jsx`):手機寬是細頁首,左網站名稱、右文章搜尋鈕與「我的」;按「我的」從底部滑出 `Nav/MePanel.jsx` —— 未登入只有語言切換與登入,登入後多寫文章、設定(含 passkey 管理、待審篇數)、登出。電腦寬同樣的東西排在上方導覽右側(`DesktopAccount`);但 **1024~1279 寬管理者登入後**右側那一排(語言、寫文章、設定、登出)放不下(英文介面 1024 寬量到頁面多出左右捲動),改成只放一顆帶待審篇數的「我的」,點了打開同一個 `MePanel`(電腦寬是置中視窗);未登入時與 1280 以上照舊(決策 23vsz-1 第 6 點,票 38vsz)。1280 這條線是 `src/hooks/useIsDesktop.js` 的 `useIsWideDesktop`,測試裡用 `mockViewport('laptop')` 切到這段寬度,守它的是 `src/Components/Nav/Nav.test.js`。頁首每一頁都一樣,旅遊地圖的搜尋框不在這裡(見下面〈旅遊地圖頁〉)。文章分類只在首頁、排在頁首底下一列,放不下時左右滑。
- **登入視窗與文章搜尋也用共用底部面板**(決策 23vsz-1 第 3 點②,票 37vsz):登入小視窗 `src/Components/LoginModal.jsx` 與頁首放大鏡打開的文章搜尋 `Nav/SearchBoxComponent.jsx` 都是下面那個 `BottomSheet`:手機寬從底部滑上、往下滑或按返回只關它,電腦寬置中、Esc 關閉。「我的」面板裡按登入是關掉「我的」、同一下打開登入視窗,登入視窗接手「我的」留下的那一筆歷史紀錄(`useBackToClose`),關掉後不留多餘的上一頁;點搜尋結果換頁用 `useSheetNavigate()`。守它們的是 `src/Components/__tests__/LoginSheet.test.js` 與 `src/Components/Nav/__tests__/SearchSheet.test.js`。
- **共用底部面板 `src/Components/BottomSheet.jsx`**(決策 23vsz-1 第 3 點②,32vsz、34vsz、36vsz 照它接;35vsz 那三頁沒有彈出視窗,沒接):任何頁面要開彈出視窗都用它,`<BottomSheet open onClose title>內容</BottomSheet>`。手機寬貼底滑上、拖把手或標題列往下拉超過 80px 就關、內容區 `overscroll-contain`;電腦寬是置中視窗;Esc、點外面、右上角關閉鈕都會關。帶 `fullScreen` 時兩種寬度都蓋滿整個畫面、黑底(看照片用,見〈旅遊標記的照片〉)。
- **返回鍵只關面板**(決策 23vsz-1 第 3 點①):`src/hooks/useBackToClose.js`,`BottomSheet` 已經帶著。面板打開時多推一筆同網址的歷史紀錄,返回鍵 / 返回手勢 / 瀏覽器上一頁退掉的是那一筆;用關閉鈕關時替使用者退掉,不留多餘的上一頁;關掉一個面板、同一下打開另一個時,新的接手舊的那一筆;面板連同元件整個被卸下時不退,留下的那一筆由下一個打開的面板接手(票 37vsz)。頁面在 `onClose` 裡沒關面板、而是在面板內退一步時(旅遊地圖頁的 `stepBack`),返回鍵用掉的那一筆會補回來。面板裡的連結換頁用同檔的 `useSheetNavigate()`(取代面板那一筆,換頁後上一頁直接回到開面板前那一頁)。守它們的是 `src/Components/__tests__/BottomSheet.test.js` 與 `src/Components/Nav/Nav.test.js`;測試裡切手機 / 電腦寬用 `src/testUtils/mockViewport.js`。
- **加到主畫面**(決策 23vsz-1 第 4 點):`public/manifest.webmanifest`(名稱、192 / 512 圖示、`display: standalone` = 沒有網址列)與 `public/apple-touch-icon.png`(180),`index.html` 指向兩者。圖示由 `public/favicon-2.png` 縮出來(macOS `sips -s format png -z <尺寸> <尺寸> public/favicon-2.png --out public/icon-<尺寸>.png`),換網站圖示時一起重產。從主畫面圖示打開直接進旅遊地圖頁(`start_url` 是 `/travel-pins-new`,決策 24vsz-1 第 25 點;網站首頁的路由不變),離線可開見下面〈旅遊地圖頁離線可用〉;不做推播。守它的是 `src/__tests__/HomeScreen.test.js`。
- **手機 App 體驗的全站設定**:`index.html` 的 viewport 帶 `viewport-fit=cover`(貼邊的頁首、底部導覽、底部面板各自用 `env(safe-area-inset-*)` 留內距)、`theme-color` 亮暗兩行與頁首 `bg-gray-50` 同色;`src/index.css` 的 `@layer base` 放點擊不閃灰框、`touch-action: manipulation`、按鈕長按不選字(不下在 body)、整頁不被拉動;`tailwind.config.js` 開 `future.hoverOnlyWhenSupported`,Tailwind 產生的 `hover:` 樣式因此包在 `@media (hover: hover) and (pointer: fine)` 裡,只在有滑鼠的裝置生效。

### 管理者自用頁:寫文章、改文章、設定(決策 23vsz-1 第 1、2、3、6 點,票 36vsz;寫文章 / 改文章的電腦版:決策 26vsz-1 第 1、3 點,票 58vsz)
- **寫文章 / 改文章**:兩頁共用 `src/Components/PostFormLayout.jsx`,各頁只把欄位交給它;它照 `useIsDesktop` 畫手機寬或電腦寬其中一份骨架(決策 26vsz-1 第 1 點:電腦版有自己的設計)。標題與其他欄位(分類、發佈到 Medium、預覽、公開狀態、標籤、代表作、語系、日期)每一格上面都有看得到的欄名(`src/Components/PostFormField.jsx`;標籤欄裡有移除鈕,欄名另放、欄位自己帶名字,代表作的勾選框本身就是欄名),兩種寬度都有。
  - **手機寬**:一欄 —— 標題、其他欄位(sm 起兩欄)、內文編輯器。存檔與重設在貼底的按鈕列,貼在底部五格導覽上方,鍵盤打開時由 `src/hooks/useKeyboardInset.js`(`visualViewport`)浮到鍵盤正上方;字數在按鈕列。編輯區自己捲到底不帶動整頁。
  - **電腦寬**(lg 起):整頁最寬 `max-w-7xl`,左邊標題與編輯器(1280 以上約 870~890 寬)、字數在編輯器下方;右邊 20rem 一欄,最上面是存檔與重設、底下是其他欄位。右欄與存檔列都**不貼在畫面上**、跟著頁面捲,所以不會蓋住任何欄位或編輯器的字;右欄比畫面高時(1280×720、標籤選滿五個)捲到頁底就看得到最下面的日期。滑鼠停在編輯器上滾到底,頁面接著捲(`MarkdownEditor.jsx` 只在手機寬加 `overscroll-behavior: contain`)。
  - **存檔回饋、讀取中、離開前先問**(票 61vsz):存檔沒成功時(連不上伺服器 —— 含瀏覽器離線,存檔的 mutation 設 `networkMode: 'always'`,離線時不暫停、恢復連線也不自己補送 ——、伺服器出錯、登入過期),存檔鈕旁(手機寬在貼底的按鈕列裡、電腦寬在右欄存檔列裡)出現 `role="alert"` 的訊息,再按存檔就重送;登入過期時 `ProtectedRoute` 會把人送回首頁,所以另跳一則全站提示。標題重複 / 空白照舊跳提示,另外訊息寫在標題欄下面、`aria-describedby` 關聯、焦點移到標題欄(`src/hooks/usePostSaveFeedback.js`)。分類與標籤讀取中是灰底脈動的佔位(與首頁熱門標籤同一種,等 300ms 才脈動)、讀不到時講出來並有重試鈕(`src/Components/PostFormQueryField.jsx`)。改文章頁的文章本身同理(票 62vsz):讀回來之前標題與內文那兩格是同一種佔位、其餘欄位包在停用的 `fieldset` 裡,而且 `setForm` 在這段時間什麼都不做,所以存不出「空白加上幾個字」;讀不到時標題那一格說「讀不到這篇文章」並有重試鈕;已經讀回來的文章背景重抓失敗時表單照常(`src/Pages/EditPost/index.jsx` 的 `postLoadState`,`src/Pages/EditPost/__tests__/EditPostLoading.test.js` 守)。有沒存的修改時,點頁內連結、按上一頁、編輯器的離開鍵、面板裡經 `useSheetNavigate()` 換頁的按鈕(「我的」面板的寫文章 / 設定、頁首搜尋結果)、兩處登出鈕先用 `ConfirmSheet` 問「留下 / 離開」,關分頁 / 重新整理掛 `beforeunload`(`src/hooks/useLeaveGuard.js`:專案是 `BrowserRouter`,`useBlocker` 用不了,所以連結在捕獲階段攔、上一頁靠多推一筆守門紀錄;面板換頁與登出經 `src/hooks/leaveRequest.js` 的 `requestLeave` 讓它先問,前往目前這一頁的不問;按上一頁選離開而分頁裡沒有更早的紀錄時,等 `BACK_FALLBACK_MS` 後改去首頁(這段時間裡按留下、或上一頁已退到別一筆紀錄,就不改去首頁);直接呼叫 `navigate()` 換頁的按鈕攔不到,新加的要經 `useSheetNavigate()`、`requestLeave` 或這個 hook 回傳的 `navigate`)。守它們的是 `src/Pages/CreatePost/__tests__/` 底下的 `PostSaveFeedback.test.js`、`PostSaveOffline.test.js`、`PostLeaveNoHistory.test.js`、`PostLeaveBackFallback.test.js`。
  - 編輯器字級寫死 16px,手機點進去畫面不放大。守它們的是 `src/Components/__tests__/PostFormLayout.test.js`、`src/Pages/CreatePost/__tests__/PostFormDesktop.test.js`(欄名、電腦寬存檔列的位置)與 `src/Components/__tests__/MarkdownEditorScroll.test.js`;蓋不蓋、點不點得到、滾輪接不接得上,jsdom 量不到,交件時用瀏覽器在 1280×720 與 1440×900 量(見下面〈電腦版的驗收〉)。
- **設定頁**:手機寬五區一欄;lg 起整頁最寬 `max-w-6xl`,最上面待審修訂版佔滿整寬(原文與修訂要並排),底下左右兩欄(左:待審草稿、標籤管理;右:AI 鑰匙、passkey)。各區的按鈕與輸入框共用 `src/Pages/Settings/controlClass.js`(44px 點擊區、按下狀態、Tab 焦點框、輸入框 16px)。
- **確認**:刪標籤、撤銷 AI 鑰匙、刪 passkey 用 `src/Components/ConfirmSheet.jsx`(確定 / 取消兩顆,放在 `BottomSheet` 裡):手機寬從底部滑上、電腦寬置中,返回鍵、Esc、取消都只關它、不離開設定頁。守它的是 `src/Pages/Settings/__tests__/SettingsSheets.test.js`。

### 電腦版的驗收(決策 26vsz-1 第 2 點)
動到畫面的前端票,電腦寬除了決策 23vsz-1 第 6 點那五條,再多驗三條(寫在各票自己的驗收):
1. **多驗一個筆電高度**:除了 1440×900,再驗 1280×720,截圖兩種都附。
2. **電腦寬每一格都要實際操作得到**:每個欄位點得到、填得到,捲到底時沒有東西被固定在畫面上的列蓋住;要有自動測試或瀏覽器實際操作的紀錄,不只截圖。寫文章 / 改文章頁(票 58vsz)的做法:用 Playwright 在 1280×720 與 1440×900 打開改文章頁、選滿五個標籤、捲到頁底,量每一個欄位與存檔列的位置有沒有重疊,點最下面的日期填一個值;滑鼠停在編輯器上連續滾輪,看頁面捲動位置到不到頁底(`page.mouse.wheel`)。
3. **交件時寫出這一頁在電腦上與手機哪裡不一樣、怎麼用寬螢幕**;寫不出來就是手機版拉寬。

### 時間軸、關於、動作偵測(決策 23vsz-1 第 1、2、6 點,票 35vsz)
- **時間軸**(`src/Pages/Timeline/index.jsx`):手機寬一欄 —— 標題、年份跳轉(黏在上方、一排左右滑,不折成好幾排)、週報小卡、各年;lg(1024px)起整頁最寬 `max-w-6xl` 置中,左邊一欄放年份跳轉(折行)與週報小卡、跟著捲動(`sticky`),右邊是各年列表。兩種排法由 `useIsDesktop` 擇一畫,頁上只有一份年份跳轉。每篇一列整列可點(標題連結的 `after:` 墊層鋪滿那一列)。
- **關於**(`src/Pages/About/`):手機寬一欄;電腦寬整頁最寬 `max-w-6xl` 置中,自我介紹與技能兩欄、作品集 lg 起三欄、經歷 xl 起兩欄、最近 5 篇與週報小卡 lg 起並排(小卡不顯示時最近 5 篇佔滿)。「回頂端」鈕手機寬浮在底部五格導覽上方、lg 起回到右下角。可點元素的共用外觀在 `aboutClass.js`(時間軸也用)。
- **動作偵測**:兩種寬度同一個深色全螢幕畫面,內容一欄最寬 `max-w-md` 置中;外殼 `fixed inset-x-0 top-0 h-[100dvh] z-[60]`(高度跟著網址列伸縮,底部的啟用鈕不被吃掉)蓋在底部導覽(z-50)與頁首之上是刻意的(「←」是頁內唯一出口),改這頁時保留。被蓋住的頁首、底部導覽、頁尾在這一頁開著時設成 `inert`(`hooks/useInertOutside.js`),鍵盤 Tab 不會走到看不見的連結上;`#root` 以外的 portal(登入小視窗)不動(`MotionDetectorPage.test.js` 守)。按住 3 秒放開才啟動、點一下允許感測器的行為不動(票 26vsz、27vsz)。
- 2026-12-06 量到三頁沒有彈出視窗(會多出東西的都是原地展開;需求方 grill-35vsz 拍板不硬造),所以沒有接 `BottomSheet`;以後加彈出視窗照〈全站骨架〉用它。
- 三頁每個連結、按鈕、勾選框與拉桿都要有按下狀態、滑鼠移上回饋、Tab 焦點框與 44px 點擊區,由 `src/testUtils/clickableFeel.js` 的 `clickablesMissingAppFeel` 在 `Timeline.test.js`、`About.test.js`、`MotionDetectorPage.test.js` 各量一次(jsdom 量不到尺寸,44px 看 class)。

### 旅遊地圖頁(決策 23vsz-1 第 3、5 點,票 32vsz)
- **版面**:`src/Pages/TravelPinsNew/index.jsx` 的整頁外框(`data-testid="travel-pins-page"`)佔滿頁首與底部導覽之間,高度用 `100dvh` 扣掉頁首、手機寬的底部五格與安全區;頁首或底部導覽改高度時這裡的數字跟著改。外框裡是清單(見下面〈清單與旅程路線〉)與地圖區塊(`data-testid="travel-pins-map-area"`):手機寬上下排(上方「地圖 / 清單」切換),電腦寬左右排。浮動按鈕(定位、放地圖點、手機手勢切換)是 `absolute`、住在地圖區塊裡;區塊帶 `isolate`,`utils/zIndex.js` 那些大 z-index 只在區塊內比,不會蓋過頁首、底部導覽與底部面板。
- **搜尋框**:`components/TravelPinsSearchBar.jsx`,浮在地圖上方(手機寬左右留邊、電腦寬靠左上),全站頁首沒有它;選了地名由 `hooks/useFlyToSearchResult.js` 把地圖飛過去。結果分兩區(見下面〈搜尋自己的足跡、鄰近的點收成一顆〉)。
- **彈出視窗**:地圖點資訊、新增 / 編輯、刪除確認、離開前確認、刪除旅程的確認(票 44vsz)共用一個底部面板 `components/PinSheet.jsx`(全站的 `BottomSheet`)。在這幾種之間切換時面板不關不開;關閉鈕、Esc、點外面、往下滑、返回鍵都走 `stores/modalStore.ts` 的 `stepBack`:改過內容的表單先問要不要放棄、離開前確認與刪除旅程的確認退回表單、沒改過的編輯退回地圖點資訊,其餘(地圖點資訊、刪除確認、新增表單)直接關,所以返回鍵不會離開地圖頁;刪除確認的「取消」鈕另外退回地圖點資訊。守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinsPageMobile.test.js`。

### 旅遊標記的照片(決策 23vsz-1 第 9、11、12、14 點,票 33vsz;決策 24vsz-1 第 8~10 點,票 42vsz)
- **一個點最多十張、三種來源**(決策 24vsz-1 第 8 點推翻了 23vsz-1 第 8 點的「一個點一張」):編輯表單的照片欄 `components/Modals/PhotoField.jsx` —— 每張是縮圖與「移除」,第一張標「封面」;「加照片」(`<input type="file" accept="image/*" multiple>`,一次可選多張,手機由系統問相簿或相機,自拍是開相機後自己切前鏡頭),底下「或貼網址」點了才展開網址欄、按「加入」多一張。滿十張(`MAX_PHOTOS`,與後端 `TravelPin::MAX_PHOTOS` 同一個數)時兩者都不能按並顯示上限說明;一次選的超過空位只加到十張、講明加了幾張。手機與電腦同一套畫面。
- **順序**:拖每張右上角的把手換位置(pointer 事件自己算,滑鼠與手指同一套;放開時用 `document.elementFromPoint` 找落在哪一張),Tab 到把手按方向鍵也能換;排第一的就是封面。
- **相簿提醒**(決策 24vsz-1 第 9 點):「加照片」底下固定一行「在這裡直接拍的照片不會存進手機相簿⋯」,是那顆按鈕的 `aria-describedby`。不做「存回手機」。
- **瀏覽器縮小**:每一張先經 `utils/shrinkPhoto.js` 縮成長邊不超過 2000 像素、品質 0.8 的 JPEG,再從 JPEG 區段表拿掉 Exif / XMP / IPTC / 註解(經緯度、時間、機型不出去);縮完仍超過 3 MB(後端上限)就擋下那一張並提示,其他張照加。**HEIC**:iPhone Safari 一般會把相簿裡的 HEIC 轉成 JPEG 再交給 `accept="image/*"` 的網頁(票 33vsz 沒在實機量過);交來的仍是 HEIC 時,Safari 自己解得開就照常縮成 JPEG,這台瀏覽器解不開(例如電腦上的 Chrome)時,照片欄顯示「這張照片在這裡讀不了⋯」,不靜默。縮小的單元測試在 `__tests__/shrinkPhoto.test.js`(jsdom 沒有畫布,解碼與編碼用假的;假的編碼器故意保留拍攝資訊,驗的是程式自己拿掉)。
- **從照片讀拍攝地點與時間**(決策 24vsz-1 第 10 點):選照片時、縮小之前,`utils/readPhotoExif.js` 讀 JPEG Exif 的 GPS 與拍攝時間(`DateTimeOriginal`,有 `OffsetTimeOriginal` 就照它的時區,沒有就當成這台裝置的時區);一次選多張時只用這一批第一張讀得到的,HEIC 與沒有拍攝資訊的讀不到、什麼都不顯示。讀到而且位置(相差超過約 50 公尺)或日期與表單上的不同,`components/Modals/PhotoInfoPrompt.jsx` 在照片欄下方顯示一行「這張照片是 4/3 拍的,帶有拍攝位置,要用這個位置和日期嗎?」(不顯示地名:反查地名要把照片的位置送給 Mapbox,那等於在按「用」之前就把它送出裝置;`TravelPinPhoto.test.js` 斷言這時沒有帶著那組座標的請求)。按「用」才把表單的座標、造訪日期換成照片的,並把拍攝時間當成記下來的時間 `recorded_at` 送出(新增與修改都送,決策 24vsz-1 第 7 點);按「不用」或不理就維持。讀到的位置只在裝置上用,按「用」之前不離開裝置。
- **按「儲存」才送**:照片和其他欄位同一個請求送出,送的是排好的整份清單 `photos`(`src/APIs/travel-pins.js`:原有的送 `{id}`、新貼的送 `{url}`、新選的檔送 `{file}`;帶檔時改 multipart、每張是 `photos[<順序>][id|url|file]`,修改用 POST + `_method=PUT`)。按取消什麼都不送,主機上不留檔;修改時沒動照片就不帶 `photos`(一送就是整份取代,清單裡沒有的那幾張後端會連檔刪掉)。照片欄位、上限與舊檔刪除的 API 契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Photos〉;讀回來的每個點帶 `photos: [{id, url}]`,`photo_url` 是封面那一張。
- **地圖點內容上的照片**:`components/Popups/PhotoCarousel.jsx`。多張時是左右滑的一排(CSS scroll-snap)、右上角「目前 / 共幾張」、底下小圓點,lg 起左右兩顆箭頭;點任一張從那一張打開放大畫面。只有一張時沒有箭頭與指示,與票 33vsz 時一樣。
- **放大畫面**:`components/PhotoViewer.jsx`,放在 `PinSheet` 的同一個底部面板裡、以 `BottomSheet` 的 `fullScreen` 樣子顯示(兩種寬度都蓋滿畫面、黑底、安全區內距),所以從地圖點資訊點開照片再返回,歷史紀錄裡只有面板那一筆;`stores/modalStore.ts` 的 `stepBack` 讓照片退回地圖點資訊。`openModal('photo', {photos, index, title, pin, pinId})`。返回鍵、Esc、關閉鈕、往下滑(沒放大時)、點照片外的黑色區域都會關;載入中顯示「照片載入中…」,打不開顯示「照片無法顯示」。兩指縮放、點兩下放大、放大後拖著看、電腦上滾輪縮放,手勢用 pointer 事件自己算(容器 `touch-action: none`)。**多張時換張**:上方「2 / 3」、左右兩顆鈕(兩種寬度都有)、鍵盤左右鍵,以及**沒放大時**左右滑超過 60px;一下手勢先看第一段往哪動,橫的算換張、往下的算關閉,兩指是縮放;**放大時**拖動只是看照片別處、不換張(要換先點兩下縮回或按鈕)。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinPhoto.test.js`(含中英翻譯鍵)、`readPhotoExif.test.js`(測試用的帶 Exif JPEG 由 `src/testUtils/jpegWithExif.js` 組)與 `shrinkPhoto.test.js`;手勢的實機手感、iPhone 的 HEIC、iPhone 交給網頁的照片還帶不帶位置,要正式站 https + 實機才驗得了。

### 旅遊標記的錄音(決策 24vsz-1 第 3、11 點,票 43vsz)
- **一個點零到五段、每段最多三分鐘**:表單第一屏、照片欄下面的錄音欄 `components/Modals/VoiceNoteField.jsx`。「開始錄音」按一下開始、畫面顯示「錄音中」與「已錄 / 3:00」、再按一下停止;錄滿三分鐘自動停並說明。「上傳音檔」選現成的檔(例如 iPhone 語音備忘錄的 `.m4a`),超過 10 MB(先看大小)或三分鐘(`utils/readAudioDuration.js` 用 `<audio>` 讀長度)當場擋下、講明原因,讀不出長度的也擋。每段可以試聽、移除;滿五段(`utils/voiceNotes.js` 的 `MAX_VOICE_NOTES`,與後端 `TravelPin::MAX_VOICE_NOTES` 同一個數)錄音與上傳都不能按並顯示上限說明。麥克風被拒、沒有麥克風、瀏覽器不能錄時講明原因,上傳那條路照樣能用。錄音中或讀檔中儲存鈕不能按。
- **錄音**:`hooks/useVoiceRecorder.js`(`getUserMedia` + `MediaRecorder`,64 kbps,每秒交一塊資料)。錄之前照 `RECORDING_MIME_TYPES` 的順序問瀏覽器能錄哪一種,**先 MP4(AAC)、再 WebM(Opus)**:2026-12-07 票 43vsz 量到電腦 Google Chrome 158 照這個順序錄出 `audio/mp4`(AAC,64 kbps 設定下約 44 kbps),那個檔 Playwright 的 WebKit 播得出來;iPhone Safari 照這個順序應該也錄 MP4,但實機沒量。只能錄 WebM 的瀏覽器錄出來的那段,iPhone 播不播得了由瀏覽器決定(見下)。Chrome 錄的 MP4 是分段的,檔頭寫的長度只有第一段(量到 3.5 秒的檔讀出 1.02 秒),所以畫面上的長度一律用存下來的 `duration`。頁面切到背景(iPhone 切 App、鎖螢幕)或麥克風被收走時主動停下、已錄到的那一段留著並講一聲;按取消、關面板時錄到一半的丟掉、麥克風一定放掉。長度用計時算(Chrome 錄的 WebM 檔頭沒有長度),跟著檔一起送 `duration`。瀏覽器還在問麥克風權限時(`status` 是 `starting`)畫面顯示「等待麥克風⋯」、錄音鈕不能按,不顯示「正在錄音」;這時按取消,權限之後才給也照樣放掉麥克風。
- **播放**:`components/VoiceNotePlayer.jsx`(圓形播放 / 暫停鈕、第幾段、`已播 / 總長`、進度條、播不了時顯示「這段錄音在這個瀏覽器播不了」)。全頁只有一個 `<audio>`,在 `stores/voicePlayerStore.js`(不掛在任何元件上),所以**在地圖點內容按播放、再點開照片左右滑,聲音不斷**;同時只播一段,按另一段換過去。`PinSheet.jsx` 以「看哪個點」為範圍(`display` 與 `photo` 算同一個),換到別的點、進表單、關面板時停掉。地圖點內容的錄音在照片下面(`DisplayPopup.jsx`,`data-testid="pin-voice-notes"`)。清單裡有錄音的那一則,標題那一列鎖頭旁邊多一個 🎙️(`components/List/PinListItem.jsx`,報讀「有 N 段錄音」;45vsz 交辦,由 `TravelPinsList.test.js` 守)。
- **按「儲存」才送**:錄音和照片、其他欄位同一個請求送出,送的是排好的整份 `voice_notes`(`src/APIs/travel-pins.js`:原有的送 `{id}`、新的送 `{file, duration}`;帶檔時 multipart、每段是 `voice_notes[<順序>][id|file|duration]`)。修改時沒動錄音就不帶 `voice_notes`(一送就是整份取代,清單裡沒有的後端連檔刪掉);全部移除時送一個空的 `voice_notes`。錄音欄位、上限、格式與刪除的 API 契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Voice notes〉。
- **CSP**:還沒存的錄音試聽用 `blob:` 網址,`deployment/nginx/blog.learn-or-die.com.conf` 的 `$csp_media` 因此多了 `blob:`(套用到伺服器由需求方親手做),由 `src/__tests__/cspHeader.test.js` 守。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinVoiceNotes.test.js`(含中英翻譯鍵與每顆按鈕的手機 App 手感;錄音用假的 `MediaRecorder`)。iPhone 錄的在電腦 Chrome 播、電腦 Chrome 錄的在 iPhone 播、iPhone 切到背景時的行為,jsdom 量不到,要正式站 https + 實機才驗得了。

### 旅遊標記的可見性:只有自己看 / 公開(決策 24vsz-1 第 17、18 點,票 40vsz)
- **表單**:新增與編輯表單多一個「誰看得到」兩格分段選擇 `components/Modals/VisibilityField.jsx`(只有自己看 / 公開,底下一行說明跟著換;票 39vsz 起收在表單的「更多」裡);新增時預設只有自己看,編輯時顯示那個點現在的值,切過就算改過(離開前會問)。按儲存時跟其他欄位一起送 `visibility`(`src/APIs/travel-pins.js`)。
- **地圖點內容**:只有自己看的點,`components/Popups/DisplayPopup.jsx` 最上面有一個深色的「🔒 只有自己看」標示;公開的沒有。一般訪客拿不到私人點,看得到這個標示的是登入的管理者,以及拿非公開連結打開的人(見〈非公開連結〉)。
- **找不到**:網址帶 `?pin=<id>` 而後端對那個點回 404(不存在,或訪客碰到只有自己看的點,後端兩者回同一種)時,`components/PinNotFoundNotice.jsx` 在搜尋框下方浮一行「找不到這個地圖點」(可關),不開任何點。
- **登入狀態一變就重抓清單**:`index.jsx` 在登入 / 登出時把旅遊標記的查詢整組重設、登出時順手關掉開著的面板,登出後地圖上與面板裡都不留著私人點。
- 可見性那一格的 API 契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Visibility〉。守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinVisibility.test.js`。

### 現場記一筆:貓掌鈕、表單第一屏、標題可不填、存失敗明講、背後記時間(決策 24vsz-1 第 2~4、6、7 點,票 39vsz)
- **貓掌鈕**(`components/PlacePinButton.jsx`,位置由 `index.jsx` 的 `handlePlacePin` 決定):手機寬(`useIsDesktop` 為否)按下去用 `hooks/useGeolocation.js` 的 `locateOnce` 問一次手機定位,以定位回來的位置開新增表單、地圖飛過去;定位中貓掌鈕轉圈、不能連按。拿不到定位(被拒絕、逾時、裝置不支援)退回地圖畫面中心,表單最上面一行提示位置可能要調。電腦寬照舊以地圖畫面中心開表單、不定位。點地圖空白處(`SymbolsManager.jsx`)與定位鈕的行為沒動。
- **背後記的時間**:手機寬按貓掌的那一刻(`new Date().toISOString()`)放進表單草稿的 `recorded_at`,儲存新點時一起送;定位失敗退回地圖中心的那一筆照樣帶(它仍是現場記的)。電腦寬貓掌、點地圖空白處、編輯既有的點都不帶。這一格的 API 契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Recorded time〉。
- **表單**(`components/Modals/EditPinModal.jsx`,新增與編輯同一張):第一屏是照片欄、筆記、取消與儲存;標題、造訪日期、可見性(`VisibilityField`)、旅程(票 44vsz)、影片與文章(票 47vsz)、既有點的座標收在預設收合的「更多」裡(`aria-expanded`),沒展開時那些欄位不在畫面上。
- **標題可以不填**:按儲存時標題是空的,就由 `utils/placeTitle.js` 以座標向 Mapbox 反查最近的一個地名、送出「<地名>附近」;查不到、失敗或五秒內沒回,改用日期時間(`YYYY-MM-DD HH:mm`,有記下來的時間用那一刻,否則用按儲存的那一刻)。存好之後照常在「更多」裡改標題。
- **儲存失敗**:表單不關,照片、筆記與「更多」裡的欄位都留著,儲存鈕上方顯示「沒有送出去」(`role="alert"`)與一顆「再試一次」;送出中儲存鈕與再試鈕都不能按,不會送兩次。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinQuickCapture.test.js`(含中英翻譯鍵)。手機上的定位權限詢問、真實的定位精度與 Mapbox 反查回來的地名,要正式站 https + 實機才驗得了。

### 旅程:把地圖點收成一趟(決策 24vsz-1 第 5、15、16 點,票 44vsz)
- **表單的旅程欄** `components/Modals/TripField.jsx`(在表單的「更多」裡、「誰看得到」下面):按下展開一塊原地的清單(不是彈出視窗)—— 上面一個找旅程的框、「不屬於任何一趟」、打了不存在的名字時多一個「建立「…」」、其餘每一趟一列(名字與起訖日期,右邊改名、刪除兩顆)。打新名字選上時只記在表單上,**按儲存才建立**:`EditPinModal.jsx` 先送建立旅程、拿到編號再送地圖點(帶 `travel_trip_id`);建好就記住編號,地圖點那一步失敗重按儲存不會再建一趟。改名在那一列原地改、當場送出。
- **自動帶上一趟**(第 5 點):新增表單沒動過旅程欄時,帶「造訪日期最近的那個點」(同一天取後建的)的那一趟;那個點不屬於任何一趟、或離今天超過 `TRIP_CARRY_OVER_DAYS`(14 天,往前往後都算,只寫在 `utils/tripCarryOver.js`)就不帶;帶上時欄位下面一行小字說明,可以改掉。帶上來的不算改過(離開時不問)。
- **刪除旅程**:按某一列的刪除,`PinSheet` 這同一個底部面板換成 `components/Modals/TripDeleteConfirm.jsx`(`modalStore` 的 `modalData.tripDelete`),說明裡面的點會留著、只是不再屬於任何一趟;取消、返回鍵、Esc 都退回表單(`stepBack`),表單內容由 `modalData.draft` 接回來;確認才送出刪除,表單上選著的若正是這一趟就變回不屬於任何一趟。
- **地圖點內容**:屬於某一趟的點,`DisplayPopup.jsx` 在造訪日期下面多一行「🧳 旅程名 起–訖」;不屬於任何一趟沒有這一行。點的回應只帶 `{id, name}`,起訖從旅程清單拿。訪客也看得到(後端只給訪客至少有一個公開點的旅程)。
- **資料**:`src/APIs/travel-trips.js`。旅程清單的查詢鍵掛在 `TRAVEL_PINS_QUERY_KEYS.all` 底下,所以登入狀態一變跟著地圖點整組重設;新增、修改、刪除地圖點後也重抓(起訖由點算)。改名、刪除時順手把快取裡那幾個點的 `travel_trip` 換掉。
- 旅程的 API 契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Trips〉。守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelTrip.test.js`(含旅程欄每一顆按鈕的手機 App 手感)。

### 清單與旅程路線(決策 24vsz-1 第 21、22 點,票 45vsz)
- **擺法**:手機寬地圖頁上方一條「地圖 / 清單」切換(`components/ViewToggle.jsx`,選哪一邊記在 `stores/listStore.js` 的 `view`);選清單時清單佔滿原本地圖的區域,地圖區塊帶 `hidden` 藏起來(連同浮動按鈕)但不卸下,切回地圖時 `map.resize()`。電腦寬清單固定在左欄(`lg:w-96`、自己捲動)、地圖在右邊,沒有切換。
- **分段與順序**:`utils/pinSections.js` —— 每趟旅程一段(標題是旅程名與起訖,起訖用旅程清單給的),不屬於任何一趟的點照年份各成一段,段與段照各自最晚的造訪日期由新到舊穿插;段裡照 `utils/pinOrder.js`:造訪日期由早到晚,同一天先照管理者拖過的 `day_order`、再照背後記的 `recorded_at`、沒有時間的排最後照建立先後。路線用同一份順序。
- **每一則**(`components/List/PinListItem.jsx`):封面縮圖(`photo_url`;沒有照片是 📍 佔位圖)、標題、造訪日期(照 UTC 排曆日)、筆記去掉 Markdown 後的前兩行(`line-clamp-2`)、只有自己看的點有 🔒,有錄音的點在它旁邊有 🎙️(票 43vsz 加,見〈旅遊標記的錄音〉)、有影片的點再多一個 🎬(票 47vsz 加,見〈影片連結與文章連結〉)。
- **連動**:點一則 → `hooks/useFocusPin.js`(手機寬先切回地圖,地圖飛過去,打開那個點的內容面板,與點地圖上的足跡同一個 `PinSheet`)。電腦寬點地圖上的足跡 → 面板打開那個點,左欄就捲到那一則並標示(`aria-current`);手機寬不做這個方向。
- **顯示一趟旅程(交給 46vsz、48vsz 的接口)**:`stores/listStore.js` 的 `showTrip(tripId | null)`。清單上點旅程段標題是開 / 關(手機寬開的時候切回地圖)。`components/TripRoute.jsx` 把那一趟的點照清單順序用直線連起來(`utils/tripRoute.js`,線畫在足跡圖層底下)、`fitBounds` 到整趟;只有一個點就只縮放、不畫線;`null` 拿掉線。平常地圖上沒有線。點的清單本來就只有讀者看得到的,所以訪客的線只連公開的點。選了一趟時地圖旁浮一張卡片(`components/SelectedTripCard.jsx`:旅程名、起訖、一顆箭頭、一顆叉叉,底下是旅程的顯示區),清單捲到那一趟的段落。卡片可以收合(決策 26vsz-1 第 5~7 點,票 59vsz):箭頭收合 / 展開,收著只剩旅程名、起訖與兩顆鈕的一條,顯示區藏起來(不卸下,編到一半的不丟;正在播的影片停掉、換回縮圖,`TravelVideos.jsx` 的 `VideosHiddenContext`,需求方 2026-12-10 拍板),線留著;叉叉是拿掉線、離開這一趟(`showTrip(null)`),只有圖示,給輔助工具讀的名字是「關閉路線」。手機寬預設收著、電腦寬預設開著;使用者收過或展開過之後換看另一趟保持上次的狀態(`listStore` 的 `tripCardOpen`,`null` 是還沒動過、照寬度的預設),離開地圖頁或重新整理回到預設。守它的是 `TravelPinsList.test.js`〈選了一趟旅程時的卡片可以收合〉與 `TravelPinLinks.test.js` 裡「地圖旁卡片」開頭的兩條(在播時收合、編到一半收合)。`showTrip` 比地圖點與旅程先到時,等那一段出現才捲(`PinList.jsx`)。
- **旅程的顯示區(交給 47vsz、48vsz 的接口)**:`stores/tripPanelStore.js` 的 `registerTripPanelSection(key, Component)`(回傳取消登記的函式);`components/TripPanel.jsx` 把登記的每一塊依序畫在清單每一趟段標題底下(`where="list"`)與上面那張卡片裡(`where="map"`),Component 拿到 `{trip, where}`。沒有人登記時掛載點是空的、`empty:hidden` 不佔位置。
- **同一天之內的拖曳排序**(登入後、同一段裡同一天有兩則以上才有把手):`components/List/useDayDrag.js` 用 pointer 事件自己算(滑鼠與手指同一套,把手 `touch-none`),放開時只有同一天、同一段的那一則算數,被拖的換到它的位置,送出那一天全部的點、只換這一段的那幾個(手動順序一天一份);拖到別天或別一段(別一趟,或不屬於任何一趟)都彈回、什麼都不送,改歸屬走選取模式的「歸進」(決策 24vsz-1 第 16、22 點)。把手也收上下方向鍵。一次只存一份:上一次還沒回來時把手停用、拖或按方向鍵都不送(失敗時換回送出前的順序,兩份同時在途會讓舊的失敗蓋掉新的)。存檔 `useSaveDayOrder`(`src/APIs/travel-pins.js`,先換快取、失敗換回來;成功或失敗都只動 `day_order` 一格,在途期間選取模式的修改與刪除照樣留著);契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Day order〉。
- **選取模式**(登入後清單右上「選取」):每一則多一格勾選,點整列是勾 / 取消;底部動作列(`components/List/SelectionBar.jsx`)勾了至少一則才能按 —— 歸進旅程(`BatchTripSheet.jsx`,共用 `BottomSheet`:選一趟、不屬於任何一趟,或打新名字先建一趟)、設成公開、設成只有自己看、刪除(`ConfirmSheet`,寫明幾個)。後端沒有批次端點,`useBatchUpdateTravelPins` / `useBatchDeleteTravelPins` 一個點一個請求、只送要改的那一格,失敗幾個講幾個;成功的換進快取時保留快取裡的 `day_order`(同一天的順序只由排序存檔改)。登出時離開選取模式。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinsList.test.js`(含手感與中英翻譯鍵)與 `__tests__/pinOrder.test.js`。拖曳在手機上的手感要實機才看得出來。

### 搜尋自己的足跡、鄰近的點收成一顆(決策 24vsz-1 第 23、24 點,票 46vsz)
- **搜尋框結果分兩區**:上「我的足跡」、下「地名」,某一區沒有結果就連標題都不畫。足跡由 `utils/searchFootprints.js` 在前端已經拿到的地圖點與旅程清單裡找(不另外問後端):點比對標題與筆記、旅程比對名字,不分大小寫、字串裡有就算中;錄音內容不比對。訪客拿到的只有公開的點與至少有一個公開點的旅程,所以搜不到只有自己看的東西。足跡打一個字就開始找;地名照舊兩個字起才向 Mapbox 查;每打一個字、選了一則、清掉都換一代,排隊中或查詢中的舊一代不送出、不寫回、不留轉圈。鍵盤上下鍵依序走過足跡的點、旅程、地名,Enter 選、Esc 收起;電腦寬底下一行操作提示。
- **點結果**:足跡裡的點交給 `hooks/useFocusPin.js`(與點清單的一則同一條路:手機寬切回地圖、飛過去、打開內容);旅程呼叫 `stores/listStore.js` 的 `showTrip`(畫線、縮放、出現旅程卡片,見〈清單與旅程路線〉);地名照舊。
- **收合**:`components/SymbolsManager.jsx` 的地圖點資料來源開 Mapbox 的收合(`utils/pinClusters.js` 的 `CLUSTER_SOURCE_OPTIONS`:半徑 40 像素、縮放 14 以上不收)。收起來的是一顆靛藍色、帶點數的圓(`travel-pins-clusters` 與 `travel-pins-cluster-count` 兩層,直徑至少 44px,滑鼠移上框線加粗,手指或滑鼠按下的當下變深色、放開或取消復原);足跡兩層只畫沒被收起來的點,原本的對比色照舊。點圓用 `getClusterExpansionZoom` 放大到它分得開的那一層;點地圖空白處的判斷把圓算成「點到東西」,不會開新增表單。
- **飛到某一個點時不停在圓上**:`utils/pinClusters.js` 用同一套演算法(supercluster,Mapbox 內部也是它;半徑照 Mapbox 的換法乘 16)算 `revealZoom` —— 那個點至少要放大到哪一層才不在任何一顆圓裡。帶 `?pin=<id>` 的網址、點清單的一則、點搜尋結果,都飛到「原本要飛的層級」與它取大的那一層。改收合的半徑或最大層級只改 `pinClusters.js` 那兩個數字,兩邊一起變。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinSearchAndClusters.test.js`(含中英翻譯鍵與搜尋結果每一列的手感);收合在真的地圖上長什麼樣、手指點圓的手感,要有 Mapbox token 的環境才看得到。

### 影片連結與文章連結(決策 24vsz-1 第 13、14 點,票 47vsz)
- **在哪編**:地圖點表單的「更多」裡、旅程欄下面兩個欄位(`components/Links/VideoLinksField.jsx`、`PostLinksField.jsx`);旅程在 45vsz 交出的「旅程的顯示區」裡編 —— `index.jsx` 以 `registerTripPanelSection('links', TripLinksSection)` 登記 `components/Links/TripLinksSection.jsx`,所以清單每一趟段標題底下與地圖旁那張卡片兩處都有(卡片裡 `where="map"`,縮圖排成兩欄、點開的那一支佔滿一列,地圖不被一張大縮圖蓋住);登入的管理者按「編輯影片與文章」在原地展開同樣兩個欄位(不另開彈出視窗),按儲存送 `PATCH travel-trips/{id}` `{video_urls, post_ids}`(`useUpdateTravelTripLinks`,`src/APIs/travel-trips.js`)。訪客那一區只有縮圖與相關文章;沒有連結時整塊不畫,`TripPanel` 的 `empty:hidden` 照舊不佔位置。
- **影片欄**:一次貼一個、加到五支(`utils/travelLinks.js` 的 `MAX_VIDEOS`,與後端 `TravelPin::MAX_VIDEOS` 同一個數)、上下移、移除。貼的不是 YouTube 影片網址就當場在欄位下說明(`role="alert"`)、不加進去;認得哪些網址樣子由 `youtubeVideoId` 決定,與後端 `App\Rules\V1\YouTubeVideoUrl` 同一份規則(一般、短網址、shorts、live、embed)。
- **文章欄**:打標題的幾個字,`src/APIs/posts.js` 的 `usePostPicker` 用文章列表的 `posts?search=` 中英各查一次合在一起(文章列表只回一個語系;草稿不在列表裡,所以挑不到草稿),點一筆加進已連的清單,上限五篇(`MAX_POSTS`)、可移除;已連的不再出現在結果裡。不貼網址。
- **按「儲存」才送**:表單動過影片或文章才帶 `video_urls`(網址照順序)/ `post_ids`(文章編號照順序),一送就是整份取代;沒動就不帶,後端不動。帶照片或錄音檔改 multipart 時是 `video_urls[<順序>]`、`post_ids[<順序>]`,清空送空字串(`src/APIs/travel-pins.js`)。契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Videos and posts〉。
- **地圖點內容與旅程顯示區的呈現**:`components/Links/TravelVideos.jsx` —— 每支先是一張縮圖(`i.ytimg.com`),點了才在原地換成播放器並開始播(`www.youtube-nocookie.com/embed/…?autoplay=1`),沒點的不載入播放器,同時只開一支;每支底下固定一顆「到 YouTube 看」(新分頁)。YouTube 設成「私人」的影片內嵌播不出來、iPhone 瀏覽器裡的 360 影片不能轉視角,都靠這顆按鈕,所以不能省。`components/Links/RelatedTravelPosts.jsx` —— 「相關文章」一區列出連到的文章標題,點了開文章頁(在面板裡換頁走 `useSheetNavigate()`);一篇都沒有時不顯示;管理者看得到的未公開文章旁有「未公開」標示(後端給的 `is_unpublished`,訪客拿不到這種文章)。在 `DisplayPopup.jsx` 裡排在照片與錄音之後。
- **CSP**:播放器從不留 cookie 的 `www.youtube-nocookie.com` 載入,`deployment/nginx/blog.learn-or-die.com.conf` 的 `$csp_frame` 因此多了它(套用到伺服器由需求方親手做);縮圖在 `img-src` 原本的 `https:` 裡。由 `src/__tests__/cspHeader.test.js` 守。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinLinks.test.js`(含網址辨認、中英翻譯鍵與每顆按鈕的手機 App 手感)。私人影片在內嵌播放器裡的樣子、iPhone 上 360 影片與內嵌播放,jsdom 量不到,要正式站 + 實機才驗得了。

### 非公開連結:把只有自己看的點或一整趟分享給朋友(決策 24vsz-1 第 19、22 點,票 48vsz)
- **網址**:`/travel-pins-new?share=<識別碼>`(`utils/urlUtils.js` 的 `generateShareUrl`),不帶點或旅程的編號;`?pin=<編號>` 照舊只開得到讀者看得到的點。
- **管理**:`components/Share/ShareLinkControls.jsx`(產生、網址、複製、關掉;有連結時顯示「這個點 / 這一趟目前有一個分享連結」)。地圖點內容(`DisplayPopup.jsx`)只在登入、而且點是只有自己看時顯示它,公開的點用原本的複製連結。旅程的那一塊用 45vsz 的接口 `registerTripPanelSection('share-link', …)` 登記(`components/Share/TripShareLinkSection.jsx`,在 `index.jsx` 登記),只畫在選了那一趟時地圖旁的卡片裡(`where="map"`),清單每一趟段標題底下不畫 —— 畫的話一打開清單就要替每一趟各查一次。資料是 `src/APIs/travel-share-links.js`。
- **拿連結的人**:`src/APIs/travel-pins.js` 的 `useSharedContent` 照網址的 `share` 讀 `GET travel-share-links/<識別碼>`,`useTravelPins` 把被分享的點併進一般清單、`useTravelTrips` 把那一趟換成連結讀回來的版本(起訖照全部的點算),所以地圖、清單、路線都只比一般訪客多出被分享的那一份。`hooks/useShareLinkPage.js`:點的連結打開那個點的內容、地圖有了就飛過去;旅程的連結呼叫 `showTrip`(45vsz 的接口)畫線、縮放、清單捲到那一段。拿連結的人複製那個私人點時,給的是分享網址。影片與文章連結(票 47vsz)照一般訪客顯示:地圖點內容與旅程卡片裡的 `TripLinksSection` 都看得到,文章只有後端給的公開、不是草稿的那幾篇;編輯、刪除與「編輯影片與文章」都要登入才出現,拿連結的人沒有。
- **失效**:後端對不存在與已關掉的識別碼回同一個 404,`components/Share/ShareLinkNotice.jsx` 在搜尋框下浮一行「這個分享連結已失效或不存在」(可關),其餘照一般訪客。
- **不外流**:帶 `share` 時頁面加 `<meta name="robots" content="noindex, nofollow">` 與 `<meta name="referrer" content="strict-origin">`(往外只送網域;不用 `no-referrer`,因為限定網域的地圖金鑰靠來源網域認),離開地圖頁拿掉;這樣打開的那一次不載 GA(`src/googleAnalytics.js`,GA 會把整個網址送到 Google)。照片與錄音檔本身不受連結保護(決策 24vsz-1 第 20 點)。
- API 契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Private share links〉。守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelShareLink.test.js`(含中英翻譯鍵與按鈕手感)與 `src/__tests__/googleAnalytics.test.js`。

### 旅遊地圖頁離線可用(決策 24vsz-1 第 25 點;重送不重複:決策 28vsz)
- **打得開**:正式建置時 `src/serviceWorker/precachePlugin.js`(掛在 `vite.config.js`)產生 `build/sw.js`,預先存下 `index.html`、加到主畫面用的描述檔與圖示、入口那一包與旅遊地圖頁(`src/Pages/TravelPinsNew/index.jsx`)靜態 import 到的每一包程式與樣式;建置時找不到旅遊地圖頁那一包就讓建置失敗。`sw.js` 的本體是 `src/serviceWorker/sw.js`:頁面先問網路、拿不到回存下的 `index.html`(部署後新版立刻生效);`/static/` 先用存下的;只接管同源的 GET,後端 API 與 Mapbox 不經它。`src/serviceWorker/register.js` 只在正式建置註冊(`main.jsx`)。地圖底圖不存:離線時地圖區塊上方一行說明(`components/Offline/OfflineMapNotice.jsx`)、不顯示地圖載入錯誤,貓掌鈕照樣可按(手機寬用定位;沒有地圖中心又拿不到定位時提示)。
- **上次載入過的點**:`useTravelPins` / `useTravelTrips` 每次讀成功就把結果存進這台裝置(`src/offline/travelPinsDb.js`,IndexedDB `travel-pins-offline` 的 `snapshots`,管理者與訪客分兩份,登出時刪掉管理者那一份);請求沒有回應時改讀它。離線時地圖點內容裡的照片、錄音、影片改成一行說明(`OfflineMediaNotice.jsx`),清單與搜尋結果的照片縮圖改成寫著「離線」的方塊(`OfflinePhotoThumb.jsx`);搜尋只出「我的足跡」、不查地名。還沒送出的那幾筆也搜得到(標著還沒送出,點了打開那一筆的修改表單),但不畫在地圖與清單上。
- **離線新增**:新點按儲存時離線,或送出時才發現沒有回應,整筆(照片與錄音存成檔案內容)存進同一個資料庫的 `queue`(`offline/queueEntry.js`),表單關掉、頁面上方一條「還有 N 筆沒送出」(`PendingQueueBar.jsx`),點了打開待送出清單(`PendingQueueList.jsx`,`PinSheet` 的 `pending`;每筆可修改(改完存回裝置)、刪除(先確認))。標題沒填時排隊的那一筆用日期時間,補送成功後若查得到地名、而且使用者沒改過標題,再送一次把標題換成「<地名>附近」。旅程欄選了新名字的,補送時先建旅程。**修改或刪除已經在網站上的點**離線時不排隊,顯示需要網路、表單內容留著。
- **補送**(`offline/useOfflineSync.js`):頁面打開、回到前景、恢復連線時各觸發一次,另有「現在送出」;照排隊先後一筆一筆送。每一筆帶排隊時產生的識別碼 `client_ref`(UUID),後端看過的識別碼回傳既有那一筆、不新建(契約正本在後端 `TRAVEL_PINS_FRONTEND_API_GUIDE.md`〈Offline resend〉),所以回應沒收到時整筆留著、下次用同一個識別碼重送。後端確認成功才從裝置刪掉;回 401 停下、整筆留著、顯示需要重新登入,登入後接著送;回 422 那一筆標出原因、接著送下一筆;其他錯誤停下。補送輪到每一筆時先把它標成正在送出、再從裝置重讀(送的是最新內容),讀完再看一次;正在送出的那一筆在待送出清單與搜尋結果裡不能改、不能刪,各入口在動作當下讀 `isQueuedSending`(`offlineQueueStore.js`)擋,不靠按鈕的停用;使用者已開著修改表單或刪除確認的那一筆這一輪跳過,修改存好就接著送。排隊超過 `STALE_AFTER_DAYS`(3 天,只寫在 `queueEntry.js`)的有醒目提醒。
- **加到主畫面的提醒**(`InstallHint.jsx`):登入、而且不是從主畫面打開(`display-mode: standalone` 或 iPhone 的 `navigator.standalone`)時顯示,可關掉,關掉後這台瀏覽器不再出現(localStorage `travel_pins_install_hint_dismissed`)。
- 守它們的是 `src/Pages/TravelPinsNew/__tests__/TravelPinOffline.test.js`(用 `fake-indexeddb`;離線用 `navigator.onLine` 加 `online` / `offline` 事件模擬)與 `src/__tests__/OfflineServiceWorker.test.js`(預存清單、建置失敗、`sw.js` 在假的 service worker 環境裡的行為、註冊)。iPhone 從主畫面打開、飛航模式下打開與存一筆、iPhone 多久清掉存下的東西,jsdom 量不到,要正式站 https + 實機才驗得了。
- **iPhone 實機**(票 49vsz 驗收 13):從主畫面打開、飛航模式下存一筆、恢復連線補送,需求方 2026-12-23 在正式站實測通過。**排隊的東西放七天以上還在不在沒有實測**(需求方 2026-12-23 決定不做),依據只有 WebKit 的說明:Safari 七天沒用就清掉網站存下的東西,這條不套用在加到主畫面的網頁 App 上 —— 它有自己的使用天數,打開就重算(WebKit 部落格〈Full Third-Party Cookie Blocking and More〉,2020-03)。日後有人實機看到排隊的東西被清掉,改這一行。

### 目錄
- `src/APIs/` —— 依 domain 分檔的 react-query hooks：`auth.js`、`passkeys.js`、`aiKeys.js`、`posts.js`、`categories.js`、`tags.js`、`travel-pins.js`、`travel-trips.js`、`travel-share-links.js`、`motionAudios.js`；底層 `axios.js`（base URL、`withCredentials:true`、XSRF cookie 設定）與 `useAxios.js`（攔截器：401 開登入彈窗、403 導回首頁）。
- `src/stores/` —— 所有 Zustand store 集中在 `index.js`（見下）。
- `src/offline/` —— 旅遊地圖頁存在裝置裡的東西(IndexedDB);`src/serviceWorker/` —— 離線打得開用的 `sw.js` 與產生它的建置外掛(見〈旅遊地圖頁離線可用〉)。
- `src/Pages/` —— 路由級頁面（Posts、SinglePost、CreatePost、EditPost、About、Timeline、TravelPinsNew、MotionDetector、Settings、Passkeys（設定頁的一區）、Demo）。
- `src/Components/` —— 共用元件（Nav、Layout、LoginModal、ProtectedRoute、Modal、MarkdownEditor、PostMetadata、Footer…）。
- `src/hooks/` —— 自訂 hooks（`useCreatePostForm`、`useEditPostForm`、`useDebounce`、`usePostFormCache`、`useScrollDirection`、`useBodyScrollLock`、`usePageMeta`、`usePostListParams`、`useKeyboardInset`）。
- `src/wallet/getProvider.js` —— 取得 ethers provider：桌機用 injected `window.ethereum`，行動端用 WalletConnect（`EthereumProvider` + QR modal）。
- `src/locales/` —— `en.json`、`zh-TW.json`。
- `src/mocks/` —— MSW（`server.js`、`handlers.js`），測試用。

### Zustand stores（`src/stores/index.js`）
持久化到 localStorage 的：`useAuthStore`（isLoggedIn）、`useLocaleStore`（locale，預設 en，含 `initializeFromNavigator`）、`usePostFormStore`、`useEditPostFormStore`（依 postId 分存）。非持久化的：`useCategoryStore`、`usePaginationStore`、`usePostSortStore`、`usePostTagsStore`、`useLoginModalStore`、`useMetaMaskModalStore`。store 內有 `isClient` 等 SSR 安全檢查。

首頁文章列表的頁數、分類、排序、標籤**以網址為正本**(`/?category=2&sort=updated_at&page=3&tags=5`,等於預設值的不寫;票 14,決策 17-1 第 7 點),讀寫都經 `src/hooks/usePostListParams.js`,守它的是 `src/Pages/Posts/__tests__/PostListUrl.test.js`。`useCategoryStore` 票 14 起只拿來讓導覽列標示目前分類(首頁照網址把它跟上);`usePaginationStore`、`usePostSortStore`、`usePostTagsStore` 票 14 起首頁不再讀,留著沒刪(各自有單元測試)。

### 認證流程（passkey 與 Web3）
登入流程的正本是後端 `my-blog-backend/CLAUDE.md`〈Web3 / MetaMask authentication〉與〈Passkey (WebAuthn) authentication〉那兩段（決策 5：API 契約由後端持有），這裡不另寫一遍。前端這一側的實作位置：

- **passkey**（決策 15，登入小視窗的主按鈕）：`src/APIs/passkeys.js`（`usePasskeyLogin` 與管理頁用的 hooks，瀏覽器端 WebAuthn 交給 `@simplewebauthn/browser`）、`src/Components/LoginModal.jsx`、管理區 `src/Pages/Passkeys/`(票 18 起掛在後台設定頁裡)。這一側不 import 錢包程式（`src/Pages/Passkeys/__tests__/Passkeys.test.js` 最後一條守著）。
- **錢包**：`src/APIs/auth.js` 的 `useLoginWithMetaMask`，provider 取得在 `src/wallet/getProvider.js`；在登入小視窗裡收在「改用錢包登入」底下。
- 導覽列的登入按鈕只打開登入小視窗，不直接叫錢包。

## 前端主機 nginx
版控正本是 `deployment/nginx/blog.learn-or-die.com.conf`(決策 11-1;套用到伺服器由需求方親手做,套用前比對的指令在檔頭)。除了 SPA 本身,它還把抓預覽的機器人打文章頁、以及 `/sitemap.xml` 轉給後端(票 16,決策 17-1 第 6 點;兩個入口的契約在後端 `CLAUDE.md`〈Bot-only entry points〉)。機器人名單寫在檔內那個 `map`;改名單或轉送規則後跑 `deployment/nginx/test-preview-routing.sh [nginx 版本]`(要 docker,起兩個暫用容器、跑完收掉)。沒有圖的文章,卡片用 `public/og-default.png`(1200×630)。CSP 是真的擋的(票 05):新接一個外部服務(腳本、API、iframe、音檔來源)要在同檔的 `$csp_*` 變數補來源,否則正式站會被瀏覽器擋下(`media-src` 另含 `blob:`,給還沒存的錄音試聽用,票 43vsz);`index.html` 不放內嵌 script(GA 由 `src/googleAnalytics.js` 載入)。標頭的形狀由 `src/__tests__/cspHeader.test.js` 守,違規報告在後端主機的 `storage/logs/csp-YYYY-MM-DD.log`。

## 怎麼跑起來截圖

（票 09 摸出來的做法；不碰別人起的容器，自己起的用自己的專案名 / 連接埠、截完收掉。）

- **只看畫面、不連後端**：用一次性容器跑 dev server，連接埠避開 3000，例如
  `docker run --rm -d --name <名字> -p 3009:3000 -v "$PWD":/app -w /app node:22.18.0-alpine sh -c "yarn dev --host 0.0.0.0"`
  （先在同樣的容器裡 `yarn install` 過）。開 `http://localhost:3009/`。dev 模式讀 `.env.development`（API 打 `http://localhost/api`）；後端沒起時讀取類 API 會失敗，但版面照樣出來。⚠️ git worktree 裡沒有 `.env.development`（不進版控），這時 `VITE_API_URL`、`VITE_API_VERSION` 都是 `undefined`，API 請求會打到同源、以 `/undefined/` 開頭的路徑（2026-11-12 票 10 量到的是 `/undefined/categories?locale=en`、`/undefined/posts/487?locale=en`；攔截時用 `/\/undefined\//` 比對最穩）；首頁 `/` 會因為讀不到文章而整頁空白，拍登入小視窗改用 `/about`。
- **首頁列表、載入中的佔位外框**(票 14):沒有後端時首頁打的是 `/undefined/posts?...`、`/undefined/categories?...`、`/undefined/tags?...`;用 Playwright 的 `page.route(/\/undefined\//, …)` 把路徑換成 `https://blog-api.learn-or-die.com/api/v1/…`(只讀公開資料的 GET)再 `route.fetch` + `route.fulfill`,首頁就有真文章。要拍佔位外框,就讓文章那一支先等幾秒再回。
- **登入小視窗**：未登入時,電腦寬按上方導覽右側的登入按鈕;手機寬按頁首「我的」、再按面板裡的登入。
- **要登入才看得到的頁**（例如 `/passkeys`）：`ProtectedRoute` 先看 localStorage 裡 zustand 的 `learn_or_die_auth_storage`（`state.isLoggedIn`）；沒有後端時可以先在 localStorage 寫 `learn_or_die_auth_storage` = `{"state":{"isLoggedIn":true},"version":0}`，再用瀏覽器自動化把 API 回應攔下來假造（例如 Playwright 的 `context.route`：`is-logged-in` 回 204、`passkeys` 回 `{data:[…]}`），只為截圖，不代表真的登入。語系可寫 `learn_or_die_locale_storage` = `{"state":{"locale":"zh-TW"},"version":0}`。
- **要真實文章內容才看得出來的頁**（「關於我」、文章頁）：本機後端讀不到資料時（2026-11-12 票 10 時本機 `posts` 回 500），可以把要用的公開讀取 API 回應先存成 JSON 檔（`curl -H 'Accept: application/json' https://blog-api.learn-or-die.com/api/v1/posts/<id>` 這類只讀公開資料的 GET），放進 scratchpad 用 `python3 -m http.server <port> --bind 127.0.0.1` 開出來，再用 Playwright 的 `context.route(/\/undefined\//, …)` 把請求轉給它（`route.fetch({url})` + `route.fulfill({response})`）。截完把那個 http.server 關掉。
- **票 18 新增的頁(後台設定、年表頁、草稿文章頁、編輯頁的狀態選單)**:正式站的後端還沒有這幾支新 API(`posts/drafts`、`ai-keys`、`grouped-posts?category_id=`、`posts/{id}/publish`),所以截圖時一律在 `context.route(/\/undefined\//, …)` 裡假造回應;`grouped-posts` 可以先把公開文章列表(`posts?locale=…&page=…`)抓下來,在本機照分類分組成同樣形狀的 JSON,再用 `python3 -m http.server` 開出來轉給它。Playwright MCP 的 `browser_run_code_unsafe` 裡直接 `page.screenshot({path: '<票根>/screenshots/…'})` 寫得到 repo 外面,不必繞 `.playwright-mcp/`;但它在 route handler 外面設的 `globalThis` 變數,handler 裡讀不到(票 18 量到),要改狀態就整個 `unrouteAll` 後重設。
- **動作偵測頁 `/motion-detector`**(票 28vsz):要登入(照上一條寫 localStorage、`is-logged-in` 回 204),音檔清單 `motion-audios` 在 route 裡假造(要紅字就回 500)。開發模式下音檔清單載入完,上方才多出「播放等級」那一排,啟用鈕會往下移 —— 等那一排出現再量按鈕位置,否則滑鼠按在鈕外。按住 3 秒用 `page.mouse.down()` → 等 3.2 秒 → `mouse.up()`;2026-11-19 量到:桌機寬 1280 時在按住中呼叫 `page.screenshot` 會讓按住被取消(截下來已是放開的畫面),手機寬 390 沒有這個問題,所以「按滿 3 秒」那張用手機寬拍。
- **文章列表與文章頁**(票 34vsz):照上面「要真實文章內容」那一條把 `posts?…`、`posts/<id>`、`categories`、`tags` 存成 JSON 轉給它;要看刪除確認就照「要登入」那一條寫 localStorage、`is-logged-in` 回 204。開發模式右下角那顆圓形圖示是 TanStack Query 的開發工具(只在 dev 出現),手機寬時會蓋住底部導覽的「關於」;截圖前用 `addInitScript` 注入一段 CSS 把 `.tsqd-open-btn-container` 藏起來。
- **寫文章、改文章、設定頁**(票 36vsz):照「要登入」那一條寫 localStorage、`is-logged-in` 回 204,`categories`、`tags`、`posts/<id>`(改文章)、`posts/drafts`、`posts/revisions`(分頁形狀 `{data, links, meta: {current_page, last_page, per_page, total}}`,每筆帶 `post`,見後端〈修訂版〉;票 65ve4)、`ai-keys`、`passkeys` 都在 `context.route(/\/undefined\//, …)` 裡假造。要看確認面板就點某一列的「刪除」/「撤銷」。手機鍵盤在 Playwright 裡叫不出來,按鈕列浮到鍵盤上方那一段只有元件測試守,實機要在手機上看。
- **旅遊地圖頁的清單與路線**(票 45vsz):沒有後端時照下一條開地圖頁,把 `travel-pins`、`travel-trips` 在 `context.route(/\/undefined\//, …)` 裡假造;手機寬按上方「清單」。地圖底圖出不來,線畫不出來;要拍「選了一趟」就點旅程段標題,地圖旁的卡片照樣出來。要看選取模式與拖曳把手照「要登入」那一條寫 localStorage、`is-logged-in` 回 204。
- **旅遊地圖頁的搜尋結果與收合的圓**(票 46vsz):照下一條開地圖頁,`travel-pins`、`travel-trips` 在 `context.route(/\/undefined\//, …)` 裡假造、`api.mapbox.com/geocoding` 用 `context.route` 假造,在 `#location-search-input` 打字就看得到兩區的結果;點旅程那一列會出現旅程卡片。收合的圓畫在 Mapbox 的圖層裡,沒有 token 的 worktree 拍不到(2026-12-07 量到),由 `TravelPinSearchAndClusters.test.js` 守。
- **旅遊地圖頁 `/travel-pins-new`**(票 32vsz):worktree 沒有 `VITE_MAPBOX_TOKEN`,地圖底圖出不來,地圖區塊顯示「Map Load Error」,但版面、搜尋框、浮動按鈕、彈出視窗都照常;2026-12-05 量到。搜尋結果把 `api.mapbox.com/geocoding` 用 `context.route` 假造。地圖沒載入就點不到地圖點,要拍底部面板就在 dev 模式下從頁面裡 `await import('/src/Pages/TravelPinsNew/stores/modalStore.ts')`、呼叫 `useModalStore.getState().openModal('display' | 'form' | 'delete', {pin, pinId})`(Vite dev 給的是同一個模組實體);返回鍵用 `page.goBack()`。放地圖點鈕要登入(照上面寫 localStorage)。
- **照片欄與照片放大畫面**(票 33vsz、42vsz):照上一條開地圖頁、寫 localStorage 登入;照片欄用 `openModal('form', {draft: {coordinates: [121.5, 25.0]}})`(新增)或 `openModal('form', {pin})`(編輯,`pin.photos` 給 `[{id, url}]`,給十張就看得到滿十張的樣子),選檔用 Playwright 的 `setInputFiles` 對 `[data-testid="photo-file-input"]`(可一次給多個檔;dev 模式下縮小用的是真的瀏覽器畫布)。要看「要用這個位置和日期嗎?」的提示,給一張帶 GPS 與拍攝時間的 JPEG(用 `src/testUtils/jpegWithExif.js` 的寫法自己組一張只有檔頭的,或用手機拍的原圖;只有檔頭的那種瀏覽器縮不了,照片欄會多一行「讀不了」,提示照樣出現)。地圖點內容的多張照片用 `openModal('display', {pin, pinId})`、`pin.photos` 給三張;放大畫面用 `openModal('photo', {photos, index, title, pin, pinId})`,照片網址指向 scratchpad 裡 `python3 -m http.server` 開出來的圖。要看「照片無法顯示」就給一個打不開的網址。
- **錄音欄與地圖點內容的錄音**(票 43vsz):照上一條開表單或地圖點內容;`pin.voice_notes` 給 `[{id, url, duration}]`(網址指向 scratchpad 裡 `python3 -m http.server` 開出來的音檔)。要拍「錄音中」或讓瀏覽器真的錄一段:2026-12-07 票 43vsz 量到在需求方的 Mac 上用 headless 的 Google Chrome,`getUserMedia` 不回(加 `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` 也一樣,停在「等待麥克風」);改用 `addInitScript` 把 `navigator.mediaDevices.getUserMedia` 換成回傳 `AudioContext` 振盪器接 `createMediaStreamDestination()` 的那條 stream(啟動參數加 `--autoplay-policy=no-user-gesture-required`),之後的 `MediaRecorder` 編碼仍是瀏覽器自己的。上傳用 `setInputFiles` 對 `[data-testid="voice-file-input"]`。
- **影片與文章連結**(票 47vsz):照上一條開地圖頁、寫 localStorage 登入;`travel-pins` 每個點給 `videos: [{url, youtube_id}]`、`posts: [{id, title, locale, is_unpublished}]`,`travel-trips` 每一趟也給這兩格,文章挑選打的 `posts?search=…&locale=…` 在 route 裡照 `locale` 回 `{data: [{id, post_title, locale, is_public}]}`。縮圖(`i.ytimg.com`)與點開後的播放器(`www.youtube-nocookie.com`)是真的向 YouTube 拿,用公開的範例影片編號就拍得到(2026-12-08 量到在 headless Chromium 裡點開會真的播)。表單用 `openModal('form', {pin})` 後按「更多」;點內容用 `openModal('display', {pin, pinId})`,電腦寬左欄清單的旅程顯示區也有縮圖,點播放時要限定在 `[data-testid="pin-sheet"]` 裡,否則點到面板後面那一張(它是 `inert`、點不到)。手機寬按上方「地圖 / 清單」那一條是 `role="tab"`。
- **非公開連結**(票 48vsz):照上面開地圖頁、在 `context.route(/\/undefined\//, …)` 裡假造 `travel-share-links/<識別碼>`(回 `{data: {type: 'pin', pin}}` 或 `{data: {type: 'trip', trip, pins}}`,要看失效就回 404)與管理用的 `travel-pins/<id>/share-link`、`travel-trips/<id>/share-link`(GET 回 `{data: null}` 或 `{data: {token, created_at}}`,POST 回 201)。分享頁開 `/travel-pins-new?share=<識別碼>`、不要寫登入的 localStorage;管理那一側照「要登入」那一條,私人點用 `openModal('display', {pin, pinId})`(`pin.visibility: 'private'`),旅程的那一塊在 dev 模式下 `await import('/src/Pages/TravelPinsNew/stores/listStore.js')` 後呼叫 `useListStore.getState().showTrip(<id>)`,卡片裡就有。
- **離線的樣子**(決策 24vsz-1 第 25 點):dev 模式不註冊 `sw.js`,所以「沒網路打得開」只能在 `yarn build-production` 的產物上量;畫面上的離線狀態在 dev 模式拍:dev 伺服器的模組照常要拿得到,所以不用 `context.setOffline`,改成 `addInitScript` 把 `Navigator.prototype.onLine` 換成讀 localStorage 某個旗標的 getter,`context.route(/\/undefined\//, …)` 在旗標打開時 `route.abort()`;先在線上打開地圖頁讓 `travel-pins` 讀成功(存進裝置),再打開旗標重整。排隊的那幾筆在頁面裡 `await import('/src/offline/travelPinsDb.js')` 後 `putQueued(...)` 寫進去(形狀照 `src/Pages/TravelPinsNew/offline/queueEntry.js` 的 `buildQueueEntry`),重整就有那一條與清單。2026-12-15 照這個做法拍過一輪。
- **幾個踩過的坑**（票 10）：
  - **改了程式要重啟自己的 dev 容器**：2026-11-12 票 10 在 macOS 上量到 bind mount 沒把檔案異動事件送進容器，Vite 與 Tailwind 都拿不到新內容（新寫的 class 沒出現在 CSS 裡、舊的程式還在跑），`docker restart <自己的容器>` 之後才準。HMR 的 websocket 也連不上（它找 `:3000`，對外是別的連接埠），不影響截圖。
  - **改名之後容器還看得到舊檔名**:2026-12-22 票 65ve4 量到把 `revisionDiff.js` 改名後,容器裡 `ls RevisionDiff.js` 仍然成立,Vitest 把 `./RevisionDiff` 解析到不存在的檔、元件變成 undefined;`docker restart <自己的容器>` 後才正常。macOS 檔名不分大小寫,同一個目錄裡不要有只差大小寫的兩個檔名(`Foo.jsx` 與 `foo.js`)。
  - **只差 `#錨點` 的 `page.goto` 沒有重新載入頁面**（票 10 量到：瀏覽器當成同頁跳錨點）：要量「帶錨點進來」先 `goto('about:blank')` 再 goto。
  - **Playwright MCP 的截圖只能存在 repo 底下**（它的允許路徑是工作目錄與 `.playwright-mcp/`）：存進 `.playwright-mcp/` 再搬出 repo，收尾前刪掉那個目錄，它沒有被 `.gitignore` 擋。
- 樣式：Tailwind 3（`tailwind.config.js`），共用元件在 `src/Components/`（`Modal.jsx` 是 Headless UI 的對話框，登入小視窗(票 37vsz)、文章頁的刪除確認(票 34vsz)、設定頁的確認(票 36vsz，`ConfirmSheet.jsx`)都已改用 `BottomSheet.jsx`，票 36vsz 併主線時量到已沒有程式使用 `Modal.jsx`、先留著沒刪），導覽列按鈕在 `src/Components/Nav/`;彈出視窗新做的一律用 `BottomSheet.jsx`(見〈全站骨架〉)。

## 測試
Vitest 設定在 `vite.config.js` 的 `test` 區塊（`globals:true`、`environment:'jsdom'`、`setupFiles:['./src/setupTests.js']`）。`setupTests.js` 載入 `@testing-library/jest-dom` matchers，並以 MSW 啟動 mock server（`beforeAll listen` / `afterEach resetHandlers` / `afterAll close`）。mock handler 在 `src/mocks/handlers.js`。等待上限(票 53vsz):`setupTests.js` 把 waitFor / findBy 的預設等待拉到 5 秒(`asyncUtilTimeout`),`vite.config.js` 的 `testTimeout` 是 20 秒;單條測試上限要比等待上限長,由 `src/__tests__/testTimeouts.test.js` 守。

## Vite 細節
- 自訂 plugin 把 `.js` 當 JSX 處理；path alias `@/*` 與 `src/*`。
- dev server `host: 0.0.0.0`、`port: 3000`（方便 Docker 連入）；正式 build 關閉 sourcemap，輸出到 `build/`（沿用 CRA 風格的輸出目錄名）。
- TypeScript 設定寬鬆（`strict:false`），JSX 用 `react-jsx`。Tailwind content 掃 `./src/**/*.{js,jsx,ts,tsx}`，自訂 `.no-scrollbar`。

## commit 訊息
commit 訊息依 dispatch-flow plugin 的規矩。
