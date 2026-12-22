import type { SceneFactory } from "./types";

const create: SceneFactory = () => ({ phases: [{ at: 0, label: "…" }], draw() {}, destroy() {} });
export default create;
