import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import Server from "../FlowDemo/parts/Server";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Blockchain, Cache, FeatureAlternatives, KeyBadge, Label, Provider, RouteLine, WalletCard, WalletPhone} from "./fortvaxProps";
import ArchitectureScene from "./ArchitectureScene";
import "./fortvaxMotion.css";

export default function FortVaxScene({step, orientation}) {
    const tall = orientation === "tall"
    const {reduced} = useDemoMotion()
    const appear = at => animationStyle(reduced, "demo-appear", {duration: .4, delay: at})
    const dots = (from, to, delay, color = "#f59e0b", shape = "dot") => <FlowDots paths={[{from,to}]} delay={delay} duration={.8} loop={false} color={color} shape={shape} r={6}/>
    const backend = (x,y,w=94,h=102) => <g><Server cx={x} cy={y} w={w} h={h}/><Label x={x} y={y+h/2+27} name="backend"/></g>

    if (step.id === "K1") {
        const phone = tall ? [94,22] : [168,110]
        const card = tall ? [282,47] : [135,340]
        const server = tall ? [220,249] : [452,250]
        const providers = tall ? [[80,380],[220,380],[360,380]] : [[704,140],[704,285],[704,430]]
        const chain = tall ? [220,480] : [885,285]
        const cardCenter = [card[0]+65,card[1]+42]
        const fromPhone = [phone[0]+50, phone[1]+135]
        const signedFrom = tall ? [282,115] : [270,377]
        const toBackend = tall ? [220,194] : [400,250]
        return <g>
            <RouteLine from={fromPhone} to={cardCenter}/>
            <RouteLine from={signedFrom} to={toBackend}/>
            <RouteLine from={tall ? [220,300] : [500,250]} to={tall ? [80,340] : [640,140]}/>
            <RouteLine from={tall ? [80,415] : [770,140]} to={tall ? [200,463] : [858,270]}/>
            <Part id="user"><PersonWithPhone cx={tall ? 45 : 75} cy={tall ? 85 : 180} s={tall ? 65 : 125}/><Label x={tall ? 45 : 75} y={tall ? 145 : 280} name="user" size={18}/></Part>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]} w={100} h={150}/></Part>
            <Part id="card"><WalletCard x={card[0]} y={card[1]}/></Part>
            <g data-testid="fortvax-pairing">
                {[0,1,2].map(i => <path key={i} d={tall ? `M ${219+i*12} ${64-i*5} q 14 22 0 44` : `M ${205+i*12} ${302-i*7} q 14 16 0 30`} fill="none" stroke="#0f766e" strokeWidth={3} style={animationStyle(reduced,'fv-pair',{duration:1,delay:i*.15})}/>)}
                <Label x={tall ? 239 : 176} y={tall ? 147 : 300} name="pair" size={17}/>
            </g>
            <g data-testid="fortvax-signature" style={appear(1.3)}>
                <circle cx={card[0]+117} cy={card[1]+8} r={18} fill="#15803d"/>
                <text x={card[0]+117} y={card[1]+15} textAnchor="middle" fill="white" fontSize={22}>✓</text>
                <Label x={tall ? 365 : 315} y={tall ? 24 : 365} name="sign" size={18}/>
            </g>
            <g style={appear(2)}><Label x={tall ? 320 : 340} y={tall ? 182 : 315} name="signed" size={18}/></g>
            <Part id="backend">{backend(...server)}</Part>
            {providers.map(([x,y],i) => <Part key={i} id={`provider-${i}`} state={i ? 'dim' : 'on'}><Provider x={x} y={y} letter={'ABC'[i]}/></Part>)}
            <Part id="chain" state="dim"><Blockchain x={chain[0]} y={chain[1]} small={tall}/></Part>
            {dots(fromPhone,cardCenter,.5,'#f59e0b','card')}
            {dots(signedFrom,toBackend,2,'#16a34a','card')}
            {dots(server,providers[0],3,'#16a34a','card')}
            {dots(providers[0],chain,4,'#16a34a','card')}
        </g>
    }

    if (step.id === "K4") {
        const phone = tall ? [35,16] : [44,100]
        const server = tall ? [287,88] : [345,178]
        const xs = tall ? [50,155,260,365] : [192,348,504,660]
        const ky = tall ? 260 : 414
        const cache = tall ? [220,403] : [825,414]
        const arc = tall ? `M 50 218 Q 155 150 260 218` : `M 192 368 Q 348 262 504 368`
        return <g>
            <RouteLine from={tall ? [135,88] : [150,178]} to={tall ? [235,88] : [293,178]}/>
            <RouteLine from={tall ? [287,145] : [345,240]} to={[xs[0],ky-45]}/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">{xs.map((x,i) => <KeyBadge key={i} x={x} y={ky} number={i+1} usage={i===1 ? .77 : .3} skipped={i===1} selected={i===2}/>)}</Part>
            <path d={arc} fill="none" stroke="#15803d" strokeWidth={5}/>
            <path d={`M ${xs[2]-8} ${ky-55} l 8 10 l 4 -13`} fill="none" stroke="#15803d" strokeWidth={4}/>
            <Label x={xs[1]} y={tall ? 190 : 320} name="skip" color="#15803d" size={22}/>
            <Label x={xs[1]} y={ky+90} name="nearly_full" color="#a16207" size={18}/>
            <Part id="cache"><Cache x={cache[0]} y={cache[1]} ledger/></Part>
            <g data-testid="fortvax-skip-request">
                {!reduced && <circle r={7} fill="#16a34a" style={{offsetPath:`path('${arc}')`,animation:'fv-follow 1.4s ease-in-out 1s 1 both'}}/>}
                <circle cx={xs[2]} cy={ky-45} r={7} fill="#16a34a" style={appear(2.4)}/>
            </g>
            <g style={animationStyle(reduced,'fv-cache',{duration:1,delay:2.5})}><rect x={cache[0]-53} y={cache[1]-36} width={106} height={72} rx={10} stroke="#16a34a" strokeWidth={4} fill="none"/></g>
            {dots(tall ? [135,88] : [150,178],server,0)}
            {dots(server,[xs[0],ky-45],.8)}
        </g>
    }

    if (step.id === "F4") {
        const phone = tall ? [28,10] : [35,205]
        const server = tall ? [315,85] : [283,280]
        const wx = tall ? 95 : 470, px = tall ? 330 : 700
        const ys = tall ? [245,350,455] : [130,300,470]
        const requestIn = tall ? [130,80] : [140,280]
        const serverIn = tall ? [272,80] : [240,280]
        const returnPoints = tall ? [[390,350],[410,350],[410,85],[358,85]] : [[760,300],[830,300],[830,40],[283,40],[283,230]]
        const phoneReturn = tall ? [130,110] : [140,310]
        const serverReturn = tall ? [272,110] : [240,310]
        return <g>
            <FeatureAlternatives x={wx-(tall ? 75 : 85)} y={ys[0]-65} w={tall ? 150 : 170} h={ys[2]-ys[0]+115}>
                {ys.map((y,i) => <Part key={i} id={`way-${'ABC'[i]}`} state={i===2 ? 'dim' : 'on'}>
                    <rect x={wx-48} y={y-33} width={96} height={66} rx={8} fill={i===0 ? '#f1f5f9' : '#dcfce7'} stroke={i===0 ? '#94a3b8' : '#15803d'} strokeWidth={2}/>
                    <Label x={wx} y={y+6} name={`way_${'ABC'[i]}`} size={17}/>
                </Part>)}
                <RouteLine from={[wx,ys[0]+36]} to={[wx,ys[1]-38]} color="#15803d"/>
            </FeatureAlternatives>
            <RouteLine from={requestIn} to={serverIn}/>
            <RouteLine from={tall ? [285,133] : [326,250]} to={[wx+48,ys[0]]}/>
            <RouteLine from={[wx+48,ys[0]]} to={[px-60,ys[0]]} color="#dc2626" dashed/>
            <RouteLine from={[wx+48,ys[1]]} to={[px-60,ys[1]]} color="#15803d"/>
            <g data-return-to="backend">
                <polyline points={returnPoints.map(point=>point.join(',')).join(' ')} fill="none" stroke="#15803d" strokeWidth={3}/>
                <RouteLine from={returnPoints.at(-2)} to={returnPoints.at(-1)} color="#15803d"/>
            </g>
            <g data-return-to="phone"><RouteLine from={serverReturn} to={phoneReturn} color="#15803d"/></g>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server,85,95)}</Part>
            {ys.map((y,i)=><Part key={i} id={`provider-${'ABC'[i]}`} state={i===2 ? 'dim' : 'on'}><Provider x={px} y={y} letter={'ABC'[i]} failed={i===0} failAt={1.2} active={i===1}/></Part>)}
            <Label x={tall ? 190 : 575} y={tall ? 303 : 219} name="switch" color="#15803d" size={20}/>
            <Label x={tall ? 220 : 595} y={ys[1]-21} name="retry" color="#15803d" size={18}/>
            {dots(requestIn,serverIn,0)}
            {dots(tall ? [285,133] : [326,250],[wx+48,ys[0]],.5)}
            {dots([wx+48,ys[0]],[px-60,ys[0]],1)}
            {dots([wx,ys[0]+36],[wx,ys[1]-38],1.8,'#16a34a')}
            {dots([wx+48,ys[1]],[px-60,ys[1]],2.6,'#16a34a')}
            {returnPoints.slice(1).map((point,i)=><FlowDots key={i} paths={[{from:returnPoints[i],to:point}]} duration={.5} delay={3.4+i*.5} loop={false} color="#16a34a"/>)}
            {dots(serverReturn,phoneReturn,5.8,'#16a34a')}
        </g>
    }

    if (step.id === "V3") {
        const phones = tall ? [[40,15],[300,15]] : [[35,70],[35,355]]
        const server = tall ? [220,350] : [590,285]
        const lanes = tall ? [[90,244],[350,244]] : [[330,145],[330,430]]
        return <g>
            <Label x={tall ? 220 : 340} y={tall ? 30 : 45} name="coexist" color="#15803d" size={22}/>
            {phones.map(([x,y],i) => <Part key={i} id={`version-${i+1}`}>
                <WalletPhone x={x} y={y} version={i ? 'new' : 'old'} w={100} h={150}/>
                <RouteLine from={tall ? [x+50,y+187] : [x+113,y+75]} to={tall ? [lanes[i][0],lanes[i][1]-29] : [lanes[i][0]-49,lanes[i][1]]} color={i ? '#4f46e5' : '#0f766e'}/>
                <rect x={lanes[i][0]-43} y={lanes[i][1]-23} width={86} height={46} rx={23} fill={i ? '#e0e7ff' : '#ccfbf1'} stroke={i ? '#4f46e5' : '#0f766e'} strokeWidth={2}/>
                <Label x={lanes[i][0]} y={lanes[i][1]+7} text={`v${i+1}`} size={22}/>
                <RouteLine from={tall ? [lanes[i][0],lanes[i][1]+29] : [lanes[i][0]+49,lanes[i][1]]} to={tall ? [server[0]+(i ? 35 : -35),300] : [540,server[1]+(i ? 30 : -30)]} color={i ? '#4f46e5' : '#0f766e'}/>
                <FlowDots paths={[{from:tall ? [x+50,y+187] : [x+113,y+75],to:tall ? [lanes[i][0],lanes[i][1]-29] : [lanes[i][0]-49,lanes[i][1]]},{from:tall ? [lanes[i][0],lanes[i][1]+29] : [lanes[i][0]+49,lanes[i][1]],to:tall ? [server[0]+(i ? 35 : -35),300] : [540,server[1]+(i ? 30 : -30)]}]} color={i ? '#4f46e5' : '#0f766e'} count={2} stagger={1} duration={1.8}/>
            </Part>)}
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 790} y={tall ? 453 : 200} letter="A"/></Part>
            <Part id="chain" state="dim"><Blockchain x={tall ? 335 : 790} y={tall ? 462 : 420} small={tall}/></Part>
        </g>
    }

    return <ArchitectureScene tall={tall}/>
}
