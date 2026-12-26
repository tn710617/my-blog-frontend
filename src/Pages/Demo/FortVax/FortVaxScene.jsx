import {useIntl} from "react-intl";
import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import Server from "../FlowDemo/parts/Server";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Blockchain, Cache, FeatureAlternatives, KeyBadge, Label, Provider, RouteLine, WalletCard, WalletPhone} from "./fortvaxProps";
import ArchitectureScene from "./ArchitectureScene";
import "./fortvaxMotion.css";

function ClockIcon({cx, cy, r = 24}) {
    return <g data-testid="fortvax-clock">
        <circle cx={cx} cy={cy} r={r} fill="#ecfdf5" stroke="#15803d" strokeWidth={3}/>
        <line x1={cx} y1={cy} x2={cx} y2={cy - r * .55} stroke="#15803d" strokeWidth={3} strokeLinecap="round"/>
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

    if (step.id === "K2") {
        const phone = tall ? [44, 24] : [80, 175]
        const server = tall ? [294, 110] : [410, 250]
        const keyPos = tall ? [220, 345] : [690, 250]
        const reqFrom = tall ? [150, 98] : [190, 250]
        const reqTo = tall ? [242, 98] : [355, 250]
        return <g>
            <RouteLine from={reqFrom} to={reqTo} color="#dc2626"/>
            <RouteLine from={tall ? [294, 166] : [464, 250]} to={tall ? [keyPos[0], keyPos[1] - 45] : [keyPos[0] - 40, keyPos[1]]} color="#dc2626"/>
            <FlowDots paths={[{from: reqFrom, to: reqTo}]} count={3} stagger={.35} duration={1.1} color="#dc2626"/>
            <FlowDots paths={[{from: tall ? [294, 166] : [464, 250], to: tall ? [keyPos[0], keyPos[1] - 45] : [keyPos[0] - 40, keyPos[1]]}]} count={3} stagger={.35} duration={1.1} color="#dc2626"/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]} broken/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">
                <KeyBadge x={keyPos[0]} y={keyPos[1]} number={1} usage={1} full/>
                <Label x={keyPos[0]} y={keyPos[1] - 60} name="used_up" color="#dc2626" size={22}/>
            </Part>
        </g>
    }

    if (step.id === "K3") {
        const phone = tall ? [44, 16] : [48, 100]
        const server = tall ? [294, 92] : [350, 178]
        const xs = tall ? [52, 160, 268, 376] : [200, 380, 560, 740]
        const ky = tall ? 310 : 400
        return <g>
            <RouteLine from={tall ? [150, 88] : [156, 178]} to={tall ? [242, 88] : [296, 178]} color="#15803d"/>
            <FlowDots paths={[{from: tall ? [150, 88] : [156, 178], to: tall ? [242, 88] : [296, 178]}]} count={2} stagger={.5} color="#16a34a"/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Label x={tall ? 120 : 230} y={tall ? 222 : 300} name="rotate" color="#15803d" size={22}/>
            <Part id="keys">
                {xs.map((x, i) => <g key={i}>
                    <RouteLine from={[server[0], server[1] + 87]} to={[x, ky - 44]} color="#15803d"/>
                    <FlowDots paths={[{from: [server[0], server[1] + 87], to: [x, ky - 44]}]} delay={i * .55} duration={.85} loop color="#16a34a"/>
                    <KeyBadge x={x} y={ky} number={i + 1} usage={.35} selected={i === 0}/>
                </g>)}
            </Part>
        </g>
    }

    if (step.id === "K4") {
        const phone = tall ? [35, 16] : [44, 100]
        const server = tall ? [287, 88] : [345, 178]
        const xs = tall ? [50, 155, 260, 365] : [192, 348, 504, 660]
        const ky = tall ? 260 : 414
        const cache = tall ? [220, 403] : [825, 414]
        const arc = tall ? `M 50 218 Q 155 150 260 218` : `M 192 368 Q 348 262 504 368`
        return <g>
            <RouteLine from={tall ? [135, 88] : [150, 178]} to={tall ? [235, 88] : [293, 178]}/>
            <RouteLine from={tall ? [287, 145] : [345, 240]} to={[xs[0], ky - 45]}/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">{xs.map((x, i) => <KeyBadge key={i} x={x} y={ky} number={i + 1} usage={i === 1 ? .77 : .3} skipped={i === 1} selected={i === 2}/>)}</Part>
            <path d={arc} fill="none" stroke="#15803d" strokeWidth={5}/>
            <path d={`M ${xs[2] - 8} ${ky - 55} l 8 10 l 4 -13`} fill="none" stroke="#15803d" strokeWidth={4}/>
            <Label x={xs[1]} y={tall ? 190 : 320} name="skip" color="#15803d" size={22}/>
            <Label x={xs[1]} y={ky + 90} name="nearly_full" color="#a16207" size={18}/>
            <Part id="cache"><Cache x={cache[0]} y={cache[1]} ledger/></Part>
            <g data-testid="fortvax-skip-request">
                {!reduced && <circle r={7} fill="#16a34a" style={{offsetPath: `path('${arc}')`, animation: 'fv-follow 1.4s ease-in-out 1s 1 both'}}/>}
                <circle cx={xs[2]} cy={ky - 45} r={7} fill="#16a34a" style={appear(2.4)}/>
            </g>
            <g style={animationStyle(reduced, 'fv-cache', {duration: 1, delay: 2.5})}><rect x={cache[0] - 55} y={cache[1] - 37} width={110} height={74} rx={10} stroke="#16a34a" strokeWidth={4} fill="none"/></g>
            {dots(tall ? [135, 88] : [150, 178], server, 0)}
            {dots(server, [xs[0], ky - 45], .8)}
        </g>
    }

    if (step.id === "K5") {
        const phone = tall ? [44, 16] : [48, 100]
        const server = tall ? [294, 92] : [350, 178]
        const xs = tall ? [52, 160, 268, 376] : [200, 380, 560, 740]
        const ky = tall ? 330 : 410
        return <g>
            <RouteLine from={tall ? [150, 88] : [156, 178]} to={tall ? [242, 88] : [296, 178]} color="#15803d"/>
            <RouteLine from={tall ? [server[0], server[1] + 54] : [server[0], server[1] + 58]} to={[xs[1], ky - 98]} color="#15803d"/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">
                <ClockIcon cx={xs[1]} cy={ky - 74} r={22}/>
                <Label x={xs[1]} y={ky - 108} name="reset" color="#15803d" size={22}/>
                {xs.map((x, i) => <KeyBadge key={i} x={x} y={ky} number={i + 1} usage={i === 1 ? 0 : .3} selected={i === 1}/>)}
            </Part>
            {dots(tall ? [server[0], server[1] + 54] : [server[0], server[1] + 58], [xs[1], ky - 98], .6, '#16a34a')}
        </g>
    }

    if (step.id === "K6") {
        const phone = tall ? [44, 16] : [48, 100]
        const server = tall ? [294, 92] : [350, 178]
        const xs = tall ? [36, 126, 216, 306, 396] : [140, 300, 460, 620, 780]
        const ky = tall ? 320 : 408
        return <g>
            <RouteLine from={tall ? [150, 88] : [156, 178]} to={tall ? [242, 88] : [296, 178]} color="#15803d"/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">
                {xs.map((x, i) => <KeyBadge key={i} x={x} y={ky} number={i + 1} usage={i === 4 ? .05 : .3} added={i === 4}/>)}
                <Label x={xs[4] + 6} y={ky - 80} name="add_key" color="#15803d" size={21}/>
                <RouteLine from={[server[0], server[1] + 87]} to={[xs[4], ky - 44]} color="#15803d" dashed/>
            </Part>
            {dots([server[0], server[1] + 87], [xs[4], ky - 44], 1.1, '#16a34a')}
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
        const backends = tall ? [[90, 96], [220, 96], [350, 96]] : [[190, 120], [190, 290], [190, 460]]
        const cache = tall ? [220, 250] : [480, 290]
        const providerA = tall ? [90, 420] : [780, 140]
        const providerB = tall ? [320, 420] : [780, 350]
        return <g>
            <Label x={tall ? 220 : 480} y={tall ? 330 : 196} name="synced" color="#4f46e5" size={22}/>
            {backends.map(([x, y], i) => <g key={i}>
                <Part id={`backend-${i}`}>
                    <Server cx={x} cy={y} w={tall ? 76 : 86} h={tall ? 82 : 94}/>
                    <Label x={x} y={y + (tall ? 58 : 66)} name="backend" size={16}/>
                </Part>
                <RouteLine from={tall ? [x, y + 66] : [x + 48, y]} to={tall ? [cache[0], cache[1] - 38] : [cache[0] - 58, cache[1]]} color="#4f46e5" dashed/>
                <RouteLine from={tall ? [x + 20, y + 68] : [x + 48, y + 14]} to={tall ? [providerB[0], providerB[1] - 42] : [providerB[0] - 66, providerB[1]]} color="#15803d"/>
                <FlowDots paths={[{from: tall ? [x + 20, y + 68] : [x + 48, y + 14], to: tall ? [providerB[0], providerB[1] - 42] : [providerB[0] - 66, providerB[1]]}]} delay={.6 + i * .4} duration={1.1} loop color="#16a34a"/>
            </g>)}
            <Part id="cache"><Cache x={cache[0]} y={cache[1]} usedB flash w={112} h={66} labelSize={19}/></Part>
            <Part id="provider-A" state="dim"><Provider x={providerA[0]} y={providerA[1]} letter="A" failed/></Part>
            <Part id="provider-B"><Provider x={providerB[0]} y={providerB[1]} letter="B" active/></Part>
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
