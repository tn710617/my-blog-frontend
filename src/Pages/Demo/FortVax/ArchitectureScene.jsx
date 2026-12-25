import {useIntl} from "react-intl";
import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import Database from "../FlowDemo/parts/Database";
import Wall from "../FlowDemo/parts/Wall";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Blockchain,Cache,Firewall,HealthCheck,Label,LoadBalancer,Machine,Provider,RouteLine,Stranger} from "./fortvaxProps";

export default function ArchitectureScene({tall}) {
    const {reduced} = useDemoMotion()
    const intl = useIntl()
    const g = tall ? {
        wall:{x:12,y:142,w:416,h:296}, lb:[220,55], user:[50,55], machineXs:[80,220,360], machineY:235, machineW:100,machineH:95,
        branchY:182,busY:325,db:[255,378],cache:[355,378],engineerStart:[180,495],tunnel:[75,495],door:[75,455],engineerEnd:[75,357],
        health:[390,480],healthLabel:[290,483],stranger:[382,50],labelSize:22,
    } : {
        wall:{x:270,y:80,w:600,h:440},lb:[130,170],user:[50,85],machineXs:[380,570,760],machineY:235,machineW:108,machineH:125,
        branchY:145,busY:350,db:[600,430],cache:[780,430],engineerStart:[130,510],tunnel:[235,510],door:[270,465],engineerEnd:[340,423],
        health:[914,345],healthLabel:[914,390],stranger:[914,50],labelSize:22,
    }
    const {wall,lb,machineXs,machineY,machineW,machineH,db,cache,engineerStart,tunnel,door,engineerEnd,health}=g
    const machineTop=machineY-machineH/2, machineBottom=machineY+machineH/2
    const tunnelPath=tall ? 'M 180 495 H 75 V 390' : 'M 130 510 H 235 V 465 H 340'
    const notificationPath=tall ? 'M 406 480 H 432 V 338 H 190 V 345' : 'M 897 345 H 884 V 370 H 480 V 405'
    const label = (x,y,name,extra={}) => <Label x={x} y={y} name={name} size={g.labelSize} {...extra}/>
    const movement = reduced ? undefined : {
        "--fv-start":`translate(${engineerStart[0]}px,${engineerStart[1]}px)`,
        "--fv-tunnel":`translate(${tunnel[0]}px,${tunnel[1]}px)`,
        "--fv-door":`translate(${door[0]}px,${door[1]}px)`,
        "--fv-end":`translate(${engineerEnd[0]}px,${engineerEnd[1]}px)`,
        animation:"fv-enter 2.2s ease-in-out 4s 1 both",
    }
    return <g>
        <Part id="network">
            <rect {...{x:wall.x,y:wall.y,width:wall.w,height:wall.h}} rx={12} fill="#f8fafc" stroke="#94a3b8" strokeWidth={3}/>
            <Wall x={wall.x} y={wall.y} w={wall.w} h={9}/>
            <Wall x={wall.x} y={wall.y+wall.h-9} w={wall.w} h={9}/>
            {label(tall ? 110 : 345,tall ? 172 : 117,"network")}
        </Part>
        <Part id="user">
            <PersonWithPhone cx={g.user[0]} cy={g.user[1]} s={tall ? 54 : 74}/>
            {label(g.user[0],g.user[1]+50,"user",{size:20})}
            <RouteLine from={tall ? [94,55] : [85,110]} to={tall ? [175,55] : [110,148]} color="#2563eb"/>
            <FlowDots paths={[{from:tall ? [94,55] : [85,110],to:tall ? [175,55] : [110,148]}]} count={2} color="#2563eb"/>
        </Part>
        <Part id="load-balancer"><LoadBalancer x={lb[0]} y={lb[1]} labelSize={22}/></Part>
        <Part id="containers">
            {machineXs.map((x,i)=>{
                const right=x+machineW/2+4
                const points=tall ? [[lb[0],85],[lb[0],g.branchY],[x,g.branchY],[x,machineTop]] : [[130,195],[245,195],[245,g.branchY],[x,g.branchY],[x,machineTop]]
                return <g key={i}>
                    <polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke="#2563eb" strokeWidth={2.5}/>
                    <RouteLine from={[x,g.branchY]} to={[x,machineTop]} color="#2563eb"/>
                    <Machine x={x} y={machineY} w={machineW} h={machineH} failedContainer={i===1} labelSize={tall ? 21 : 20}/>
                    <path d={`M ${right} ${machineBottom-15} V ${g.busY}`} fill="none" stroke="#a5b4fc" strokeWidth={2}/>
                    <FlowDots paths={points.slice(1).map((to,index)=>({from:points[index],to})).filter(({from,to})=>from[0]!==to[0] || from[1]!==to[1])} duration={.5} delay={i*.3} stagger={.5} color="#2563eb" loop={false}/>
                </g>
            })}
            <path d={`M ${machineXs[0]+machineW/2+4} ${g.busY} H ${machineXs[2]+machineW/2+4} M ${db[0]} ${g.busY} V ${db[1]-32} M ${cache[0]} ${g.busY} V ${cache[1]-32}`} fill="none" stroke="#a5b4fc" strokeWidth={2}/>
            {label(tall ? 350 : 760,tall ? 172 : 125,"container")}
            <path d={tall ? 'M 408 178 V 208 H 399' : 'M 819 130 V 190 H 800'} fill="none" stroke="#64748b" strokeWidth={1.5}/>
        </Part>
        <Part id="database"><Database cx={db[0]} cy={db[1]} w={85} h={60}/>{label(db[0],db[1]+56,"db")}</Part>
        <Part id="cache"><Cache x={cache[0]} y={cache[1]} usedB labelSize={g.labelSize}/></Part>
        <Part id="health-check">
            <path d={notificationPath} data-testid="fortvax-notification-path" stroke="#c2410c" strokeWidth={2} strokeDasharray="3 6" fill="none"/>
            <g style={animationStyle(reduced,"fv-patrol",{duration:3,delay:.5})}><HealthCheck x={health[0]} y={health[1]} hideLabel/></g>
            {label(g.healthLabel[0],g.healthLabel[1],"patrol",{size:tall ? 20 : 20,maxChars:tall ? undefined : 9})}
        </Part>
        <Part id="stranger"><Stranger x={g.stranger[0]} y={g.stranger[1]}/><text x={tall ? 411 : 890} y={tall ? 125 : 95} fontSize={26} fill="#dc2626">✕</text></Part>
        <Part id="tunnel">
            <path d={tunnelPath} data-testid="fortvax-tunnel-path" data-through="firewall" stroke="#bfdbfe" strokeWidth={23} strokeLinecap="round" fill="none"/>
            <path d={tunnelPath} stroke="#2563eb" strokeWidth={2.5} fill="none"/>
            <Label x={tall ? 195 : 170} y={tall ? 518 : 565} text="WireGuard" size={22}/>
            <Firewall x={door[0]} y={door[1]} labelX={tall ? 152 : 270} labelY={tall ? 462 : 535} labelSize={22}/>
        </Part>
        <Part id="engineer">
            <g data-testid="fortvax-engineer-enters" data-destination="private-network" transform={`translate(${engineerEnd[0]},${engineerEnd[1]})`} style={movement}>
                <PersonWithPhone cx={0} cy={0} s={tall ? 65 : 76}/>
                {label(0,tall ? 60 : 67,"engineer")}
                <g data-testid="fortvax-engineer-phone" role="group" aria-label={intl.formatMessage({id:"demo.fortvax.prop.engineer_phone"})}>
                    <PhoneFrame x={25} y={-35} w={tall ? 34 : 40} h={tall ? 55 : 65}/>
                    <g style={animationStyle(reduced,"demo-appear",{duration:.3,delay:3.5})}>
                        <rect x={25} y={-26} width={tall ? 90 : 120} height={30} rx={6} fill="#dcfce7" stroke="#15803d" strokeWidth={2}/>
                        {label(tall ? 70 : 85,-5,"alert",{size:20})}
                    </g>
                </g>
            </g>
        </Part>
        {!tall && <Part id="providers-chain" state="dim"><g transform="translate(840,160) scale(.65)"><Provider x={90} y={44} letter="A"/><Blockchain x={90} y={149} small/></g></Part>}
    </g>
}
