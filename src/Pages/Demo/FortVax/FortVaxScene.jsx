import {useIntl} from "react-intl";
import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import Server from "../FlowDemo/parts/Server";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Blockchain, Cache, FeatureAlternatives, ImplBox, KeyBadge, Label, LedgerFrame, LedgerRow, Provider, RouteLine, StatusBadge, WalletCard, WalletPhone} from "./fortvaxProps";
import ArchitectureScene from "./ArchitectureScene";
import "./fortvaxMotion.css";

function ClockIcon({cx, cy, r = 24, spinAt, spinFor = 1}) {
    const spin = spinAt === undefined ? undefined
        : {animation: `fv-spin ${spinFor}s linear ${spinAt}s 1 both`, transformOrigin: `${cx}px ${cy}px`}
    return <g data-testid="fortvax-clock">
        <circle cx={cx} cy={cy} r={r} fill="#ecfdf5" stroke="#15803d" strokeWidth={3}/>
        <line x1={cx} y1={cy} x2={cx} y2={cy - r * .55} stroke="#15803d" strokeWidth={3} strokeLinecap="round" style={spin}/>
        <line x1={cx} y1={cy} x2={cx + r * .42} y2={cy + r * .18} stroke="#15803d" strokeWidth={3} strokeLinecap="round"/>
        <circle cx={cx} cy={cy} r={3} fill="#15803d"/>
    </g>
}

function CalendarIcon({cx, cy, w = 48, h = 48}) {
    return <g data-testid="fortvax-calendar">
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={7} fill="#ffffff" stroke="#64748b" strokeWidth={2.5}/>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={14} rx={5} fill="#4f46e5"/>
        <line x1={cx - w * .25} y1={cy - h / 2 - 5} x2={cx - w * .25} y2={cy - h / 2 + 5} stroke="#334155" strokeWidth={3} strokeLinecap="round"/>
        <line x1={cx + w * .25} y1={cy - h / 2 - 5} x2={cx + w * .25} y2={cy - h / 2 + 5} stroke="#334155" strokeWidth={3} strokeLinecap="round"/>
        <rect x={cx - 14} y={cy - 2} width={10} height={8} rx={2} fill="#cbd5e1"/>
        <rect x={cx + 4} y={cy - 2} width={10} height={8} rx={2} fill="#cbd5e1"/>
        <rect x={cx - 14} y={cy + 10} width={10} height={8} rx={2} fill="#cbd5e1"/>
        <rect x={cx + 4} y={cy + 10} width={10} height={8} rx={2} fill="#818cf8"/>
    </g>
}

export default function FortVaxScene({step, orientation}) {
    const intl = useIntl()
    const tall = orientation === "tall"
    const {reduced} = useDemoMotion()
    const appear = at => animationStyle(reduced, "demo-appear", {duration: .4, delay: at})
    const dots = (from, to, delay, color = "#f59e0b", shape = "dot") => <FlowDots paths={[{from, to}]} delay={delay} duration={.8} loop={false} color={color} shape={shape} r={6}/>
    const backend = (x, y, w = 94, h = 102) => <g><Server cx={x} cy={y} w={w} h={h}/><Label x={x} y={y + h / 2 + 27} name="backend"/></g>

    if (step.id === "K1" || step.id === "F1" || step.id === "V1" || step.id === "A1") {
        const focusBackend = step.id === "A1"
        const phone = tall ? [94, 22] : [168, 110]
        const card = tall ? [282, 47] : [135, 340]
        const server = tall ? [220, 249] : [452, 250]
        const providers = tall ? [[80, 380], [220, 380], [360, 380]] : [[704, 140], [704, 285], [704, 430]]
        const chain = tall ? [220, 480] : [885, 285]
        const cardTarget = tall ? [card[0], card[1] + 42] : [card[0] + 65, card[1] + 42]
        const fromPhone = tall ? [phone[0] + 100, phone[1] + 95] : [phone[0] + 50, phone[1] + 135]
        const signedFrom = tall ? [card[0] + 45, card[1] + 85] : [270, 377]
        const toBackend = tall ? [220, 194] : [400, 250]
        const spot = (anim, endOn, id, children) => (
            <Part id={id} state={reduced ? (endOn ? 'on' : 'dim') : 'on'}>
                <g data-spotlight={anim} data-final-state={endOn ? 'on' : 'dim'} style={animationStyle(reduced, anim, {duration: 6.4, delay: 0})}>
                    {children}
                </g>
            </Part>
        )
        return <g>
            <RouteLine from={fromPhone} to={cardTarget}/>
            <RouteLine from={signedFrom} to={toBackend}/>
            <RouteLine from={tall ? [220, 300] : [500, 250]} to={tall ? [80, 340] : [640, 140]}/>
            <RouteLine from={tall ? [80, 415] : [770, 140]} to={tall ? [200, 463] : [858, 270]}/>
            {spot('fv-spot-user', false, 'user', <>
                <PersonWithPhone cx={tall ? 45 : 75} cy={tall ? 85 : 180} s={tall ? 65 : 125}/>
                <Label x={tall ? 45 : 75} y={tall ? 145 : 280} name="user" size={18}/>
            </>)}
            {spot(focusBackend ? 'fv-spot-phone-end-dim' : 'fv-spot-phone-end-on', !focusBackend, 'phone', <WalletPhone x={phone[0]} y={phone[1]} w={100} h={150}/>)}
            {spot('fv-spot-card', false, 'card', <WalletCard x={card[0]} y={card[1]}/>)}
            <g data-testid="fortvax-pairing" style={reduced ? {opacity: .28} : animationStyle(reduced, 'fv-spot-user', {duration: 6.4, delay: 0})}>
                {[0, 1, 2].map(i => <path key={i} d={tall ? `M ${216 + i * 12} ${60 - i * 4} q 12 18 0 36` : `M ${205 + i * 12} ${302 - i * 7} q 14 16 0 30`} fill="none" stroke="#0f766e" strokeWidth={3} style={animationStyle(reduced, 'fv-pair', {duration: 1, delay: i * .15})}/>)}
                <Label x={tall ? 236 : 176} y={tall ? 42 : 300} name="pair" size={17}/>
            </g>
            <g data-testid="fortvax-signature" style={reduced ? {opacity: .28} : animationStyle(reduced, 'fv-spot-card', {duration: 6.4, delay: 0})}>
                <g style={appear(1.3)}>
                    <circle cx={card[0] + 117} cy={card[1] + 8} r={18} fill="#15803d"/>
                    <text x={card[0] + 117} y={card[1] + 15} textAnchor="middle" fill="white" fontSize={22}>✓</text>
                    <Label x={tall ? 365 : 315} y={tall ? 24 : 365} name="sign" size={18}/>
                </g>
            </g>
            <g style={reduced ? {opacity: .28} : animationStyle(reduced, 'fv-spot-card', {duration: 6.4, delay: 0})}>
                <g style={appear(2)}><Label x={tall ? 344 : 340} y={tall ? 186 : 315} name="signed" size={18}/></g>
            </g>
            {spot('fv-spot-backend', true, 'backend', backend(...server))}
            {providers.map(([x, y], i) => i === 0
                ? <g key={i}>{spot(focusBackend ? 'fv-spot-provider-end-dim' : 'fv-spot-provider-end-on', !focusBackend, 'provider-0', <Provider x={x} y={y} letter="A"/>)}</g>
                : <Part key={i} id={`provider-${i}`} state="dim"><Provider x={x} y={y} letter={'ABC'[i]}/></Part>
            )}
            {spot('fv-spot-chain', false, 'chain', <Blockchain x={chain[0]} y={chain[1]} small={tall}/>)}
            {dots(fromPhone, cardTarget, .4, '#f59e0b', 'card')}
            {dots(signedFrom, toBackend, 2.0, '#16a34a', 'card')}
            {dots(server, providers[0], 3.4, '#16a34a', 'card')}
            {dots(providers[0], chain, 4.5, '#16a34a', 'card')}
        </g>
    }

    // 輪 key 情境的整條線:後端 → 實作 → 實作挑一把 key → 帶著 key 去服務商 → 結果回手機(決策 42ve4-1 第 2 點)。
    const K = tall
        ? {phone: [14, 10], phoneW: 90, phoneH: 135, server: [215, 62], serverW: 72, serverH: 78, impl: [350, 62], implW: 120, implH: 52,
            provider: [360, 445], providerW: 110, ky: 262, xs: {1: [350], 4: [48, 142, 236, 330], 5: [38, 122, 206, 290, 374]}}
        : {phone: [30, 60], phoneW: 100, phoneH: 150, server: [260, 135], serverW: 94, serverH: 102, impl: [480, 135], implW: 150, implH: 70,
            provider: [810, 135], providerW: 120, ky: 360, xs: {1: [480], 4: [360, 460, 560, 660], 5: [300, 400, 500, 600, 700]}}
    const kPhoneToServer = tall ? [[104, 62], [179, 62]] : [[130, 135], [213, 135]]
    const kServerToImpl = tall ? [[251, 62], [290, 62]] : [[307, 135], [405, 135]]
    const kImplToProvider = tall ? [[410, 62], [432, 62], [432, 445], [415, 445]] : [[555, 135], [750, 135]]
    const kPickFrom = tall ? [350, 88] : [480, 170]
    const kPickTo = x => [x, K.ky - 44]
    const fade = (at, children, out = false) => <g style={animationStyle(reduced, out ? "fv-fade-out" : "fv-fade-in", {duration: .4, delay: at})}>{children}</g>
    // 減少動態時只畫換過之後的那一份(決策 33ve4-1 第 4 點)。
    const swap = (at, before, after) => reduced ? after : <>{fade(at, before, true)}{fade(at, after)}</>
    const seg = (from, to, delay, duration, color) => <FlowDots paths={[{from, to}]} delay={delay} duration={duration} loop={false} color={color} r={6}/>
    const along = (points, delay, total, color, reverse = false) => {
        const pts = reverse ? [...points].reverse() : points
        const each = total / (pts.length - 1)
        return pts.slice(1).map((p, i) => <g key={i}>{seg(pts[i], p, delay + i * each, each, color)}</g>)
    }
    // 一顆請求帶著實作挑的 key 去服務商、原路回手機;K2 用完之後的請求停在實作(決策 42ve4-1 第 2 點)。
    const request = (t, keyX, {color = "#f59e0b", keyColor = "#ca8a04", back = "#16a34a", inbound = true} = {}) => <g key={`${t}-${keyX}`}>
        {inbound && seg(...kPhoneToServer, t, .4, color)}
        {inbound && seg(...kServerToImpl, t + .4, .4, color)}
        {keyX !== null && <>
            {seg(kPickFrom, kPickTo(keyX), t + .8, .3, color)}
            {seg(kPickTo(keyX), kPickFrom, t + 1.1, .3, keyColor)}
            {along(kImplToProvider, t + 1.4, .45, keyColor)}
            {along(kImplToProvider, t + 1.9, .3, back, true)}
            {seg(kServerToImpl[1], kServerToImpl[0], t + 2.2, .25, back)}
            {seg(kPhoneToServer[1], kPhoneToServer[0], t + 2.45, .25, back)}
        </>}
    </g>
    const kChain = ({broken = false, phoneSwapAt, providerLine = "#4f46e5"}) => <>
        <RouteLine from={kPhoneToServer[0]} to={kPhoneToServer[1]} color={broken ? "#dc2626" : "#4f46e5"}/>
        <RouteLine from={kServerToImpl[0]} to={kServerToImpl[1]} color={broken ? "#dc2626" : "#4f46e5"}/>
        <g data-testid="fortvax-impl-to-provider">
            {kImplToProvider.length > 2 && <polyline points={kImplToProvider.slice(0, -1).map(p => p.join(",")).join(" ")} fill="none" stroke={providerLine} strokeWidth={3}/>}
            <RouteLine from={kImplToProvider.at(-2)} to={kImplToProvider.at(-1)} color={providerLine}/>
        </g>
        <Part id="phone">{phoneSwapAt === undefined
            ? <WalletPhone x={K.phone[0]} y={K.phone[1]} w={K.phoneW} h={K.phoneH} broken={broken}/>
            : swap(phoneSwapAt, <WalletPhone x={K.phone[0]} y={K.phone[1]} w={K.phoneW} h={K.phoneH}/>, <WalletPhone x={K.phone[0]} y={K.phone[1]} w={K.phoneW} h={K.phoneH} broken/>)}
        </Part>
        <Part id="backend">{backend(K.server[0], K.server[1], K.serverW, K.serverH)}</Part>
        <Part id="provider-A"><Provider x={K.provider[0]} y={K.provider[1]} w={K.providerW} letter="A"/></Part>
    </>
    const impl = broken => <ImplBox x={K.impl[0]} y={K.impl[1]} w={K.implW} h={K.implH} tall={tall} broken={broken}/>
    const pickLine = (x, color = "#15803d", dashed = false) => <RouteLine from={kPickFrom} to={kPickTo(x)} color={color} dashed={dashed} data-pick-key={x}/>
    const ledgerBox = tall ? {x: 14, y: 392, w: 206, header: 28, rowH: 22} : {x: 20, y: 430, w: 240, header: 32, rowH: 30}
    const ledgerRowY = i => ledgerBox.y + ledgerBox.header + i * ledgerBox.rowH
    const ledgerFrame = <LedgerFrame x={ledgerBox.x} y={ledgerBox.y} w={ledgerBox.w} h={ledgerBox.header + 4 * ledgerBox.rowH + 6} small={tall}/>
    const ledgerRow = (i, usage, tone, tag) => <LedgerRow x={ledgerBox.x} y={ledgerRowY(i)} w={ledgerBox.w} h={ledgerBox.rowH} number={i + 1} usage={usage} tone={tone} tag={tag} small={tall}/>

    if (step.id === "K2") {
        const [kx] = K.xs[1]
        // 用完那一刻實作與手機一起變紅(決策 42ve4-1 第 2 點)。
        const failAt = 2.6
        return <g>
            {kChain({phoneSwapAt: failAt})}
            {swap(failAt, pickLine(kx), pickLine(kx, "#dc2626"))}
            <Part id="impl">{swap(failAt, impl(false), impl(true))}</Part>
            <Part id="keys">
                {swap(failAt, <KeyBadge x={kx} y={K.ky} number={1} usage={.75} gaugeFrom={.2} gaugeAt={.8}/>, <KeyBadge x={kx} y={K.ky} number={1} usage={1} full/>)}
                {fade(failAt, <Label x={tall ? 250 : 610} y={K.ky + 8} name="used_up" color="#dc2626" size={22}/>)}
            </Part>
            {request(0, kx)}
            {request(1.1, kx)}
            {request(failAt + .2, null, {color: "#dc2626"})}
            {request(failAt + 1.2, null, {color: "#dc2626"})}
        </g>
    }

    if (step.id === "K3") {
        const xs = K.xs[4]
        const period = 1.7
        return <g>
            {kChain({})}
            {xs.map(x => <g key={x}>{pickLine(x)}</g>)}
            <Part id="impl">{impl(false)}</Part>
            <Label x={tall ? 392 : 290} y={tall ? 196 : 280} name="rotate" color="#15803d" size={22}/>
            <Part id="keys">
                {xs.map((x, i) => <g key={i} data-turn={i + 1}>
                    <KeyBadge x={x} y={K.ky} number={i + 1} usage={.45} gaugeFrom={.25} gaugeAt={i * period + .8}/>
                    {!reduced && <rect x={x - 37} y={K.ky - 43} width={75} height={83} rx={10} fill="none" stroke="#16a34a" strokeWidth={4}
                                       style={animationStyle(reduced, "fv-blink", {duration: 1, delay: i * period + .8})}/>}
                </g>)}
            </Part>
            {xs.map((x, i) => request(i * period, x))}
        </g>
    }

    if (step.id === "K4") {
        const xs = K.xs[4]
        const openAt = 1.0, markAt = 1.7, lineAt = 2.4
        const row3 = [ledgerBox.x + ledgerBox.w, ledgerRowY(2) + ledgerBox.rowH / 2]
        const key3Bottom = [xs[2] - 16, K.ky + 64]
        return <g>
            {kChain({})}
            {fade(lineAt + .3, pickLine(xs[2]))}
            <Part id="impl">{impl(false)}</Part>
            <Part id="keys">{xs.map((x, i) => <KeyBadge key={i} x={x} y={K.ky} number={i + 1} usage={i < 2 ? .7 : .3} skipped={i < 2} selected={i === 2}/>)}</Part>
            <Part id="cache">
                <g data-testid="fortvax-ledger-open" style={reduced ? undefined : {...animationStyle(reduced, "fv-unfold", {duration: .5, delay: openAt}), transformBox: "fill-box", transformOrigin: "top"}}>
                    {ledgerFrame}
                    {[0, 1].map(i => <g key={i}>{swap(markAt, ledgerRow(i, .7, "ok"), ledgerRow(i, .7, "warn", "skip"))}</g>)}
                    {swap(lineAt, ledgerRow(2, .3, "ok"), ledgerRow(2, .3, "pick"))}
                    {ledgerRow(3, .3, "ok")}
                </g>
            </Part>
            {fade(lineAt, <RouteLine from={row3} to={key3Bottom} color="#15803d" data-testid="fortvax-ledger-to-key"/>)}
            {!reduced && <rect x={xs[2] - 37} y={K.ky - 43} width={75} height={83} rx={10} fill="none" stroke="#16a34a" strokeWidth={4}
                               style={animationStyle(reduced, "fv-blink", {duration: 1, delay: lineAt + .3})}/>}
            {seg(...kPhoneToServer, 0, .4, "#f59e0b")}
            {seg(...kServerToImpl, .4, .4, "#f59e0b")}
            {seg(row3, key3Bottom, lineAt, .5, "#16a34a")}
            {request(lineAt + .4 - .8, xs[2], {inbound: false})}
        </g>
    }

    if (step.id === "K5") {
        const xs = K.xs[4]
        // 每把 key 各自計時:key 1 先歸零、key 2 晚一點(決策 42ve4-1 第 4 點,文章 R5)。
        const clockAt = 2.2, resetAt = [3.4, 4.6]
        const clockY = K.ky + (tall ? 83 : 88), badgeY = K.ky + (tall ? 112 : 122)
        return <g>
            {kChain({})}
            {[2, 3].map(i => <g key={i}>{pickLine(xs[i])}</g>)}
            {[0, 1].map(i => <g key={i}>{swap(resetAt[i], pickLine(xs[i], "#cbd5e1", true), pickLine(xs[i]))}</g>)}
            <Part id="impl">{impl(false)}</Part>
            <Part id="keys">
                {xs.map((x, i) => i < 2
                    ? <g key={i} data-reset-at={resetAt[i]}>
                        {swap(resetAt[i], <KeyBadge x={x} y={K.ky} number={i + 1} usage={1} full/>, <KeyBadge x={x} y={K.ky} number={i + 1} usage={.02} selected/>)}
                        {fade(clockAt, <ClockIcon cx={x + 8} cy={clockY} r={tall ? 14 : 17} spinAt={reduced ? undefined : clockAt + .1} spinFor={resetAt[i] - clockAt - .1}/>)}
                        {swap(resetAt[i], <StatusBadge x={x + 4} y={badgeY} kind="full" size={tall ? 14 : 15}/>, <StatusBadge x={x + 4} y={badgeY} kind="reset" size={tall ? 14 : 15}/>)}
                    </g>
                    : <KeyBadge key={i} x={x} y={K.ky} number={i + 1} usage={.45}/>)}
            </Part>
            <Part id="cache">
                {ledgerFrame}
                {[0, 1].map(i => <g key={i}>{swap(resetAt[i], ledgerRow(i, 1, "full", "full"), ledgerRow(i, .02, "ok", "reset"))}</g>)}
                {ledgerRow(2, .45, "ok")}
                {ledgerRow(3, .45, "ok")}
            </Part>
            {request(0, xs[2])}
            {request(1.1, xs[3])}
            {request(resetAt[0] + .3, xs[0])}
            {request(resetAt[1] + .3, xs[1])}
        </g>
    }

    if (step.id === "K6") {
        const xs = K.xs[5]
        return <g>
            {kChain({})}
            {xs.slice(0, 4).map(x => <g key={x}>{pickLine(x)}</g>)}
            {fade(1.2, pickLine(xs[4], "#15803d", true))}
            <Part id="impl">{impl(false)}</Part>
            <Part id="keys">
                {xs.map((x, i) => <KeyBadge key={i} x={x} y={K.ky} number={i + 1} usage={i === 4 ? .05 : .45} added={i === 4}/>)}
                <Label x={tall ? 374 : xs[4] + 92} y={tall ? K.ky + 88 : K.ky + 8} name="add_key" color="#15803d" size={21}/>
            </Part>
            {request(0, xs[3])}
            {request(2.0, xs[4])}
            {request(3.8, xs[0])}
        </g>
    }

    if (step.id === "F2") {
        const phone = tall ? [44, 24] : [80, 175]
        const server = tall ? [294, 110] : [410, 250]
        const provider = tall ? [220, 350] : [720, 250]
        return <g>
            <RouteLine from={tall ? [150, 98] : [190, 250]} to={tall ? [242, 98] : [355, 250]} color="#dc2626"/>
            <RouteLine from={tall ? [294, 198] : [464, 250]} to={tall ? [provider[0], provider[1] - 42] : [provider[0] - 66, provider[1]]} color="#dc2626" dashed/>
            <FlowDots paths={[{from: tall ? [150, 98] : [190, 250], to: tall ? [242, 98] : [355, 250]}]} count={2} stagger={.5} color="#dc2626"/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]} broken/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider-A">
                <Provider x={provider[0]} y={provider[1]} letter="A" failed failAt={.4}/>
                <Label x={tall ? provider[0] - 70 : provider[0]} y={tall ? provider[1] - 50 : provider[1] - 54} name="down" color="#dc2626" size={22}/>
            </Part>
        </g>
    }

    if (step.id === "F3") {
        const phone = tall ? [24, 10] : [30, 205]
        const server = tall ? [310, 82] : [245, 280]
        const box = tall ? {x: 18, y: 184, w: 204, h: 322} : {x: 365, y: 62, w: 215, h: 460}
        const wx = tall ? 120 : 472
        const cardW = tall ? 116 : 124
        const px = tall ? 350 : 725
        const providerW = tall ? 104 : 120
        const ys = tall ? [248, 352, 456] : [130, 300, 470]
        return <g>
            <RouteLine from={tall ? [126, 76] : [134, 280]} to={tall ? [266, 76] : [200, 280]} color="#4f46e5"/>
            <RouteLine from={tall ? [266, 120] : [290, 280]} to={tall ? [120, 184] : [365, 280]} color="#4f46e5"/>
            <FeatureAlternatives x={box.x} y={box.y} w={box.w} h={box.h}>
                {ys.map((y, i) => <g key={i}>
                    <rect x={wx - cardW / 2} y={y - 31} width={cardW} height={62} rx={8}
                          fill={i === 0 ? '#dcfce7' : '#eef2ff'} stroke={i === 0 ? '#15803d' : '#6366f1'} strokeWidth={i === 0 ? 3 : 2}/>
                    <Label x={wx} y={y + 6} name={`way_${'ABC'[i]}`} size={17}/>
                </g>)}
            </FeatureAlternatives>
            {ys.map((y, i) => <g key={i}>
                <RouteLine from={[wx + cardW / 2, y]} to={[px - providerW / 2, y]} color={i === 0 ? '#15803d' : '#94a3b8'}/>
                <Part id={`provider-${'ABC'[i]}`} state={i === 0 ? 'on' : 'dim'}>
                    <Provider x={px} y={y} w={providerW} letter={'ABC'[i]} active={i === 0}/>
                </Part>
            </g>)}
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server, 85, 95)}</Part>
        </g>
    }

    if (step.id === "F4") {
        const phone = tall ? [24, 10] : [30, 205]
        const server = tall ? [310, 82] : [245, 280]
        const box = tall ? {x: 18, y: 184, w: 204, h: 322} : {x: 365, y: 62, w: 215, h: 460}
        const wx = tall ? 84 : 436
        const cardW = tall ? 96 : 104
        const px = tall ? 350 : 725
        const providerW = tall ? 104 : 120
        const ys = tall ? [248, 352, 456] : [130, 300, 470]
        const requestIn = tall ? [126, 76] : [134, 280]
        const serverIn = tall ? [266, 76] : [200, 280]
        const inboundPoints = tall
            ? [[266, 118], [236, 168], [8, 168], [8, ys[0]], [wx - cardW / 2, ys[0]]]
            : [[290, 255], [332, 255], [332, ys[0]], [wx - cardW / 2, ys[0]]]
        const returnPoints = tall
            ? [[px + providerW / 2, ys[1]], [424, ys[1]], [424, 82], [356, 82]]
            : [[px + providerW / 2, ys[1]], [845, ys[1]], [845, 38], [245, 38], [245, 230]]
        const phoneReturn = tall ? [126, 104] : [134, 310]
        const serverReturn = tall ? [266, 104] : [200, 310]
        const switchPos = tall ? [174, 306] : [530, 222]
        return <g>
            <FeatureAlternatives x={box.x} y={box.y} w={box.w} h={box.h}>
                {ys.map((y, i) => <Part key={i} id={`way-${'ABC'[i]}`} state={i === 2 ? 'dim' : 'on'}>
                    <rect x={wx - cardW / 2} y={y - 31} width={cardW} height={62} rx={8} fill={i === 0 ? '#f1f5f9' : '#dcfce7'} stroke={i === 0 ? '#94a3b8' : '#15803d'} strokeWidth={2}/>
                    <Label x={wx} y={y + 6} name={`way_${'ABC'[i]}`} size={17}/>
                </Part>)}
                <RouteLine from={[wx, ys[0] + 34]} to={[wx, ys[1] - 35]} color="#15803d"/>
                <Label x={switchPos[0]} y={switchPos[1]} name="switch" color="#15803d" size={tall ? 18 : 20}/>
            </FeatureAlternatives>
            <RouteLine from={requestIn} to={serverIn}/>
            <g data-testid="fortvax-impl-inbound" data-entry-side="left">
                <polyline points={inboundPoints.map(p => p.join(',')).join(' ')} fill="none" stroke="#94a3b8" strokeWidth={3}/>
                <RouteLine from={inboundPoints.at(-2)} to={inboundPoints.at(-1)} color="#94a3b8"/>
            </g>
            <RouteLine from={[wx + cardW / 2, ys[0]]} to={[px - providerW / 2, ys[0]]} color="#dc2626" dashed/>
            <RouteLine from={[wx + cardW / 2, ys[1]]} to={[px - providerW / 2, ys[1]]} color="#15803d"/>
            <g data-return-to="backend">
                <polyline points={returnPoints.map(point => point.join(',')).join(' ')} fill="none" stroke="#15803d" strokeWidth={3}/>
                <RouteLine from={returnPoints.at(-2)} to={returnPoints.at(-1)} color="#15803d"/>
            </g>
            <g data-return-to="phone"><RouteLine from={serverReturn} to={phoneReturn} color="#15803d"/></g>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server, 85, 95)}</Part>
            {ys.map((y, i) => <Part key={i} id={`provider-${'ABC'[i]}`} state={i === 2 ? 'dim' : 'on'}><Provider x={px} y={y} w={providerW} letter={'ABC'[i]} failed={i === 0} failAt={1.2} active={i === 1}/></Part>)}
            <Label x={tall ? 260 : 622} y={ys[1] - 18} name="retry" color="#15803d" size={18}/>
            {dots(requestIn, serverIn, 0)}
            {inboundPoints.slice(1).map((point, i) => <FlowDots key={`in-${i}`} paths={[{from: inboundPoints[i], to: point}]} duration={.25} delay={.45 + i * .2} loop={false} color="#f59e0b"/>)}
            {dots([wx + cardW / 2, ys[0]], [px - providerW / 2, ys[0]], 1.2)}
            {dots([wx, ys[0] + 34], [wx, ys[1] - 35], 1.9, '#16a34a')}
            {dots([wx + cardW / 2, ys[1]], [px - providerW / 2, ys[1]], 2.6, '#16a34a')}
            {returnPoints.slice(1).map((point, i) => <FlowDots key={i} paths={[{from: returnPoints[i], to: point}]} duration={.5} delay={3.4 + i * .5} loop={false} color="#16a34a"/>)}
            {dots(serverReturn, phoneReturn, 5.8, '#16a34a')}
        </g>
    }

    if (step.id === "F5") {
        // 照順序演:機器 1 遇 A 沒回應 → 改寫快取 → 快取通知機器 2、3 → 三台都連 B;線不穿過快取與服務商(決策 42ve4-1 第 5 點)。
        const F = tall
            ? {mx: 220, ys: [70, 220, 370], mw: 72, mh: 78, cache: [70, 220], cw: 104, ch: 60, A: [370, 110], B: [370, 360], pw: 110}
            : {mx: 370, ys: [110, 290, 470], mw: 86, mh: 94, cache: [110, 290], cw: 120, ch: 70, A: [790, 150], B: [790, 430], pw: 120}
        const right = F.mx + F.mw / 2, left = F.mx - F.mw / 2
        const [cx, cy] = F.cache
        const cRight = cx + F.cw / 2
        const failAt = .9, writeAt = 1.4, swapAt = 2.2, tellAt = 3.0, allAt = 4.2
        const toA = [[right, F.ys[0]], [F.A[0] - F.pw / 2, F.A[1]]]
        const toCache = [[left, F.ys[0] - (tall ? 20 : 15)], [cx, F.ys[0] - (tall ? 20 : 15)], [cx, cy - F.ch / 2 - 3]]
        const tell2 = [[cRight, F.ys[1]], [left, F.ys[1]]]
        const elbow = cRight + (tall ? 22 : 30)
        const tell3 = [[cRight, cy + F.ch / 2 - 10], [elbow, cy + F.ch / 2 - 10], [elbow, F.ys[2]], [left, F.ys[2]]]
        const toB = i => [[right, F.ys[i] + (i === 0 ? 10 : 0)], [F.B[0] - F.pw / 2, F.B[1] + (i - 1) * 10]]
        const elbowLine = (pts, color, dashed) => <>
            <polyline points={pts.slice(0, -1).map(p => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={3} strokeDasharray={dashed ? "6 5" : undefined}/>
            <RouteLine from={pts.at(-2)} to={pts.at(-1)} color={color} dashed={dashed}/>
        </>
        const switchLabel = (x, y) => <Label x={x} y={y} name="switch_to_b" color="#4f46e5" size={tall ? 14 : 16} maxChars={tall ? 6 : undefined}/>
        return <g>
            <g data-testid="fortvax-f5-try-a">
                <RouteLine from={toA[0]} to={toA[1]} color="#dc2626" dashed/>
                {seg(toA[0], toA[1], .2, .6, "#f59e0b")}
            </g>
            <g data-testid="fortvax-f5-write-cache" style={animationStyle(reduced, "fv-fade-in", {duration: .4, delay: writeAt})}>
                {elbowLine(toCache, "#a16207")}
            </g>
            {along(toCache, writeAt + .1, .7, "#a16207")}
            <g data-testid="fortvax-f5-tell" style={animationStyle(reduced, "fv-fade-in", {duration: .4, delay: tellAt})}>
                <g data-tell="2">{elbowLine(tell2, "#4f46e5", true)}{switchLabel((cRight + left) / 2, F.ys[1] - (tall ? 22 : 12))}</g>
                <g data-tell="3">{elbowLine(tell3, "#4f46e5", true)}{tall ? switchLabel(elbow - 30, F.ys[2] - 40) : switchLabel((elbow + left) / 2, F.ys[2] - 12)}</g>
            </g>
            {seg(...tell2, tellAt + .1, .6, "#4f46e5")}
            {along(tell3, tellAt + .1, .8, "#4f46e5")}
            <g data-testid="fortvax-f5-all-b" style={animationStyle(reduced, "fv-fade-in", {duration: .4, delay: allAt})}>
                {[0, 1, 2].map(i => <RouteLine key={i} from={toB(i)[0]} to={toB(i)[1]} color="#15803d"/>)}
            </g>
            {[0, 1, 2].map(i => <FlowDots key={i} paths={[{from: toB(i)[0], to: toB(i)[1]}]} delay={allAt + .2 + i * .3} duration={1.1} loop color="#16a34a"/>)}
            {F.ys.map((y, i) => <Part key={i} id={`backend-${i}`}>
                <Server cx={F.mx} cy={y} w={F.mw} h={F.mh}/>
                <Label x={F.mx} y={y + F.mh / 2 + (tall ? 17 : 20)} text={intl.formatMessage({id: "demo.fortvax.prop.machine_n"}, {n: i + 1})} size={tall ? 15 : 17}/>
            </Part>)}
            <Part id="cache">
                <Cache x={cx} y={cy} w={F.cw} h={F.ch} flash labelSize={tall ? 16 : 19}/>
                {swap(swapAt, <Label x={cx} y={cy - 6} name="use_a" size={16} color="#78350f"/>, <Label x={cx} y={cy - 6} name="use_b" size={16} color="#78350f"/>)}
                <Label x={cx} y={cy + F.ch / 2 + (tall ? 46 : 52)} name="synced" color="#4f46e5" size={tall ? 17 : 20}/>
            </Part>
            <Part id="provider-A"><Provider x={F.A[0]} y={F.A[1]} w={F.pw} letter="A" failed failAt={failAt}/></Part>
            <Part id="provider-B"><Provider x={F.B[0]} y={F.B[1]} w={F.pw} letter="B" active/></Part>
        </g>
    }

    if (step.id === "V2") {
        const phones = tall ? [[40, 15], [300, 15]] : [[44, 72], [44, 355]]
        const server = tall ? [220, 355] : [620, 285]
        const signPos = tall ? [220, 240] : [355, 285]
        const inReview = `${intl.formatMessage({id: "demo.fortvax.prop.new"})} (${intl.formatMessage({id: "demo.fortvax.prop.in_review"})})`
        const toSign = [
            tall ? [signPos[0] - 28, signPos[1] - 24] : [signPos[0] - 54, signPos[1] - 10],
            tall ? [signPos[0] + 28, signPos[1] - 24] : [signPos[0] - 54, signPos[1] + 10],
        ]
        const fromPhone = phones.map(([x, y]) => tall ? [x + 50, y + 188] : [x + 114, y + 75])
        // 路標翻成 v2 舊版壞、翻回 v1 新版壞,反覆一次,停在 v1(決策 38ve4,劇本 V2)。
        const versionState = version => {
            const brokenIndex = version === "v2" ? 0 : 1
            return <g key={version} data-testid="fortvax-version-state" data-version={version}
                      data-broken-phone={brokenIndex ? "new" : "old"}
                      style={animationStyle(reduced, `fv-version-${version}`, {duration: 6.4, easing: "linear"})}>
                <WalletPhone x={phones[0][0]} y={phones[0][1]} version="old" broken={brokenIndex === 0} w={100} h={150}/>
                <WalletPhone x={phones[1][0]} y={phones[1][1]} versionLabel={inReview} broken={brokenIndex === 1} w={100} h={150}/>
                {[0, 1].map(i => <RouteLine key={i} from={fromPhone[i]} to={toSign[i]}
                                            color={i === brokenIndex ? "#dc2626" : "#4f46e5"} dashed={i === brokenIndex}/>)}
                <rect x={signPos[0] - 48} y={signPos[1] - 24} width={96} height={48} rx={24} fill="#fef2f2" stroke="#dc2626" strokeWidth={3}/>
                <Label x={signPos[0]} y={signPos[1] + 7} text={version} size={22} color="#991b1b"/>
            </g>
        }
        return <g>
            {reduced ? versionState("v1") : <>{versionState("v2")}{versionState("v1")}</>}
            <RouteLine from={tall ? [signPos[0], signPos[1] + 28] : [signPos[0] + 52, signPos[1]]}
                       to={tall ? [server[0], 300] : [server[0] - 54, server[1]]} color="#4f46e5"/>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 820} y={tall ? 453 : 285} letter="A"/></Part>
        </g>
    }

    if (step.id === "V3") {
        const phones = tall ? [[40, 15], [300, 15]] : [[35, 70], [35, 355]]
        const server = tall ? [220, 350] : [590, 285]
        const lanes = tall ? [[90, 244], [350, 244]] : [[330, 145], [330, 430]]
        return <g>
            <Label x={tall ? 220 : 340} y={tall ? 30 : 45} name="coexist" color="#15803d" size={22}/>
            {phones.map(([x, y], i) => <Part key={i} id={`version-${i + 1}`}>
                <WalletPhone x={x} y={y} version={i ? 'new' : 'old'} w={100} h={150}/>
                <RouteLine from={tall ? [x + 50, y + 187] : [x + 113, y + 75]} to={tall ? [lanes[i][0], lanes[i][1] - 29] : [lanes[i][0] - 49, lanes[i][1]]} color={i ? '#4f46e5' : '#0f766e'}/>
                <rect x={lanes[i][0] - 43} y={lanes[i][1] - 23} width={86} height={46} rx={23} fill={i ? '#e0e7ff' : '#ccfbf1'} stroke={i ? '#4f46e5' : '#0f766e'} strokeWidth={2}/>
                <Label x={lanes[i][0]} y={lanes[i][1] + 7} text={`v${i + 1}`} size={22}/>
                <RouteLine from={tall ? [lanes[i][0], lanes[i][1] + 29] : [lanes[i][0] + 49, lanes[i][1]]} to={tall ? [server[0] + (i ? 35 : -35), 300] : [540, server[1] + (i ? 30 : -30)]} color={i ? '#4f46e5' : '#0f766e'}/>
                <FlowDots paths={[{from: tall ? [x + 50, y + 187] : [x + 113, y + 75], to: tall ? [lanes[i][0], lanes[i][1] - 29] : [lanes[i][0] - 49, lanes[i][1]]}, {from: tall ? [lanes[i][0], lanes[i][1] + 29] : [lanes[i][0] + 49, lanes[i][1]], to: tall ? [server[0] + (i ? 35 : -35), 300] : [540, server[1] + (i ? 30 : -30)]}]} color={i ? '#4f46e5' : '#0f766e'} count={2} stagger={1} duration={1.8}/>
            </Part>)}
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 790} y={tall ? 453 : 200} letter="A"/></Part>
            <Part id="chain" state="dim"><Blockchain x={tall ? 335 : 790} y={tall ? 462 : 420} small={tall}/></Part>
        </g>
    }

    if (step.id === "V4") {
        const users = tall ? [[60, 105], [165, 105], [270, 105], [375, 105]] : [[75, 90], [75, 225], [75, 360], [75, 495]]
        // 第一位留在舊版:升級是慢慢發生的,舊版還不能拔(決策 38ve4,劇本 V4);由離 v2 最近的那位先升,線不交叉。
        const upgradeAt = [null, 3.6, 2.4, 1.2]
        const lanes = tall ? {v1: [120, 270], v2: [320, 270]} : {v1: [400, 200], v2: [400, 400]}
        const server = tall ? [220, 385] : [640, 300]
        const badge = tall ? [220, 28] : [400, 40]
        const from = ([x, y]) => tall ? [x, y + 77] : [x + 40, y]
        const laneIn = lane => tall ? [lanes[lane][0], lanes[lane][1] - 23] : [lanes[lane][0] - 49, lanes[lane][1]]
        const laneOut = lane => tall ? [lanes[lane][0], lanes[lane][1] + 23] : [lanes[lane][0] + 49, lanes[lane][1]]
        const toServer = lane => tall ? [server[0] + (lane === "v2" ? 30 : -30), server[1] - 51] : [server[0] - 47, server[1] + (lane === "v2" ? 20 : -20)]
        const laneColor = {v1: "#0f766e", v2: "#4f46e5"}
        const userOn = (pos, lane, version) => <>
            <Label x={pos[0]} y={pos[1] + 68} name={version} color={laneColor[lane]} size={18}/>
            <RouteLine from={from(pos)} to={laneIn(lane)} color={laneColor[lane]} data-lane={lane}/>
            <FlowDots paths={[{from: from(pos), to: laneIn(lane)}]} color={laneColor[lane]} duration={1.4}/>
        </>
        return <g>
            <g data-testid="fortvax-approved-badge" style={appear(.2)}>
                <rect x={badge[0] - 66} y={badge[1] - 20} width={132} height={40} rx={20} fill="#dcfce7" stroke="#15803d" strokeWidth={2.5}/>
                <Label x={badge[0]} y={badge[1] + 7} name="approved" color="#15803d" size={18}/>
            </g>
            <Label x={400} y={tall ? 276 : 458} name="upgrade" color="#15803d" size={18}/>
            {users.map((pos, i) => {
                const at = upgradeAt[i]
                return <g key={i} data-testid="fortvax-v4-user" data-final-version={at ? "v2" : "v1"} data-upgrade-at={at ?? ""}>
                    <PersonWithPhone cx={pos[0]} cy={pos[1]} s={80}/>
                    {!(reduced && at) && <g style={at ? animationStyle(reduced, "fv-fade-out", {duration: .5, delay: at}) : undefined}>
                        {userOn(pos, "v1", "old")}
                    </g>}
                    {at && <g style={animationStyle(reduced, "fv-fade-in", {duration: .5, delay: at})}>
                        {userOn(pos, "v2", "new")}
                    </g>}
                </g>
            })}
            {["v1", "v2"].map(lane => <g key={lane}>
                <rect x={lanes[lane][0] - 43} y={lanes[lane][1] - 23} width={86} height={46} rx={23}
                      fill={lane === "v2" ? "#e0e7ff" : "#ccfbf1"} stroke={laneColor[lane]} strokeWidth={2.5}/>
                <Label x={lanes[lane][0]} y={lanes[lane][1] + 7} text={lane} size={22}/>
                <RouteLine from={laneOut(lane)} to={toServer(lane)} color={laneColor[lane]}/>
            </g>)}
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 840} y={tall ? 453 : 300} letter="A"/></Part>
        </g>
    }

    if (step.id === "V5") {
        const phone = tall ? [280, 26] : [44, 340]
        const server = tall ? [220, 355] : [600, 285]
        const laneV1 = tall ? [90, 240] : [330, 145]
        const laneV2 = tall ? [330, 240] : [330, 415]
        const calPos = tall ? [90, 100] : [330, 56]
        return <g>
            <CalendarIcon cx={calPos[0]} cy={calPos[1]}/>
            <Part id="version-1" state="dim">
                <rect x={laneV1[0] - 43} y={laneV1[1] - 23} width={86} height={46} rx={23} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 4"/>
                <Label x={laneV1[0]} y={laneV1[1] + 7} text="v1" size={22} color="#64748b"/>
                <line x1={laneV1[0] - 32} y1={laneV1[1] - 18} x2={laneV1[0] + 32} y2={laneV1[1] + 18} stroke="#dc2626" strokeWidth={3}/>
                <Label x={laneV1[0]} y={laneV1[1] + 48} name="removed" color="#dc2626" size={19}/>
            </Part>
            <Part id="version-2">
                <WalletPhone x={phone[0]} y={phone[1]} version="new" w={100} h={150}/>
                <RouteLine from={tall ? [phone[0] + 50, phone[1] + 187] : [phone[0] + 113, phone[1] + 75]}
                           to={tall ? [laneV2[0], laneV2[1] - 29] : [laneV2[0] - 49, laneV2[1]]} color="#4f46e5"/>
                <rect x={laneV2[0] - 43} y={laneV2[1] - 23} width={86} height={46} rx={23} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={2.5}/>
                <Label x={laneV2[0]} y={laneV2[1] + 7} text="v2" size={22}/>
                <RouteLine from={tall ? [laneV2[0], laneV2[1] + 29] : [laneV2[0] + 49, laneV2[1]]}
                           to={tall ? [server[0] + 35, 304] : [548, server[1] + 24]} color="#4f46e5"/>
                <FlowDots paths={[
                    {from: tall ? [phone[0] + 50, phone[1] + 187] : [phone[0] + 113, phone[1] + 75], to: tall ? [laneV2[0], laneV2[1] - 29] : [laneV2[0] - 49, laneV2[1]]},
                    {from: tall ? [laneV2[0], laneV2[1] + 29] : [laneV2[0] + 49, laneV2[1]], to: tall ? [server[0] + 35, 304] : [548, server[1] + 24]},
                ]} color="#4f46e5" count={2} stagger={.9} duration={1.6}/>
            </Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 800} y={tall ? 453 : 285} letter="A"/></Part>
        </g>
    }

    return <ArchitectureScene stepId={step.id} tall={tall}/>
}
