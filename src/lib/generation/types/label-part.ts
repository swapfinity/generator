import type { Geom2, Geom3 } from '@jscad/modeling/src/geometries/types';

export type PartState = 'OK' | 'WARN' | 'ERROR';

export type LabelElement2D = {
	id: string;
	/** centered to the origin */
	shape: Geom2;
};

export type LayoutElement = {
	name: string;
	element2D: LabelElement2D;
	/** distance from the origin in mm */
	position: [x: number, y: number];
	state: PartState;
};

export type LabelPart3D = { name: string; geometry: Geom3; state: PartState };
