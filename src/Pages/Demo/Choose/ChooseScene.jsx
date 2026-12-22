import GrabScene, {GRAB_GEOMETRY} from "./GrabScene";
import ImportScene from "./ImportScene";

export const CHOOSE_STAGE = {wide: GRAB_GEOMETRY.wide.size, tall: GRAB_GEOMETRY.tall.size}

export default function ChooseScene({scenario, step, orientation}) {
    return scenario.id === "import"
        ? <ImportScene step={step} orientation={orientation}/>
        : <GrabScene step={step} orientation={orientation}/>
}
