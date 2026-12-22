import type { Geom3 } from "@jscad/modeling/src/geometries/types";

export type PartState = 'OK' | 'WARN' | 'ERROR';

export type LabelPart3D =
    { name: string; geometry: Geom3; state: PartState }
