import * as jscad from '@jscad/modeling';
import type { Geom3 } from '@jscad/modeling/src/geometries/types';
import { strToU8, zipSync } from 'fflate';

// the type definition of generalize doesn't match its actual export
const generalize = jscad.modifiers.generalize as unknown as (
    options: { snap?: boolean; simplify?: boolean; triangulate?: boolean },
    geometry: Geom3
) => Geom3;

export const THREE_MF_MIME_TYPE = 'model/3mf';

const DEFAULT_PART_NAME_PREFIX = 'part_';

export type ThreeMfPart = {
    geometry: Geom3;
    name?: string;
};

/**
 * Generates a 3mf file from the given parts.
 *
 * All parts are written into a single object, so they keep their position relative to each other.
 * Vertices are shared between triangles, which makes the resulting mesh watertight.
 *
 * Every distinct geometry color becomes a material and is assigned to its own extruder, in order of
 * first appearance. The extruders are stored in the PrusaSlicer config, as the 3mf core specification
 * has no concept of them.
 * @param parts parts without a name are called part_1, part_2, ... based on their position
 * @param name the name of the object containing all parts
 * @returns 
 */
export const serializeTo3mf = (parts: ThreeMfPart[], name = 'model'): Uint8Array => {
    const vertices: string[] = [];
    const triangles: string[] = [];
    const volumes: string[] = [];
    const colors: string[] = [];

    parts.forEach(({ geometry, name: partName }, partIndex) => {
        const mesh = toIndexedMesh(geometry);
        if (mesh.triangles.length === 0) {
            return;
        }

        const color = getHexColor(geometry);
        if (!colors.includes(color)) {
            colors.push(color);
        }
        const colorIndex = colors.indexOf(color);
        const vertexOffset = vertices.length;
        const firstTriangle = triangles.length;

        for (const [x, y, z] of mesh.vertices) {
            vertices.push(`<vertex x="${x}" y="${y}" z="${z}"/>`);
        }
        for (const [a, b, c] of mesh.triangles) {
            triangles.push(
                `<triangle v1="${a + vertexOffset}" v2="${b + vertexOffset}" v3="${c + vertexOffset}" pid="1" p1="${colorIndex}"/>`
            );
        }

        volumes.push(
            `<volume firstid="${firstTriangle}" lastid="${triangles.length - 1}">` +
            `<metadata type="volume" key="name" value="${escapeXml(partName || `${DEFAULT_PART_NAME_PREFIX}${partIndex + 1}`)}"/>` +
            `<metadata type="volume" key="volume_type" value="ModelPart"/>` +
            `<metadata type="volume" key="extruder" value="${colorIndex + 1}"/>` +
            `</volume>`
        );
    });

    return zipSync({
        '[Content_Types].xml': strToU8(CONTENT_TYPES_XML),
        '_rels/.rels': strToU8(RELS_XML),
        '3D/3dmodel.model': strToU8(createModelXml(escapeXml(name), getPosition(parts), vertices, triangles, colors)),
        'Metadata/Slic3r_PE_model.config': strToU8(createPrusaConfigXml(escapeXml(name), volumes)),
    });
};

// helpers - position

/**
 * Returns the translation that moves the parts so that all coordinates are 0 or greater, as
 * recommended by the 3mf core specification.
 */
const getPosition = (parts: ThreeMfPart[]): string => {
    const [min] = jscad.measurements.measureAggregateBoundingBox(parts.map(({ geometry }) => geometry));
    return min.map((value) => -value).join(' ');
};

// helpers - color
const DEFAULT_COLOR = '#FFFFFF';

const getHexColor = ({ color }: Geom3): string => {
    if (!color) {
        return DEFAULT_COLOR;
    }
    const toHex = (channel: number) => Math.round(channel * 255).toString(16).padStart(2, '0');
    // alpha is ignored
    return `#${color.slice(0, 3).map(toHex).join('')}`.toUpperCase();
};

// helpers - mesh
type Point = [number, number, number];
type IndexedMesh = { vertices: Point[]; triangles: Point[] };

const VERTEX_PRECISION = 1e5;

const toIndexedMesh = (geometry: Geom3): IndexedMesh => {
    const { polygons } = generalize({ snap: true, triangulate: true }, geometry);
    const vertices: Point[] = [];
    const triangles: Point[] = [];
    const indexByKey = new Map<string, number>();

    const getVertexIndex = (vertex: ArrayLike<number>): number => {
        // + 0 turns -0 into 0
        const point = Array.from(vertex, (n) => Math.round(n * VERTEX_PRECISION) / VERTEX_PRECISION + 0) as Point;
        const key = point.join();
        let index = indexByKey.get(key);
        if (index === undefined) {
            index = vertices.push(point) - 1;
            indexByKey.set(key, index);
        }
        return index;
    };

    for (const polygon of polygons) {
        const triangle = polygon.vertices.map(getVertexIndex) as Point;
        // skip triangles that collapsed to a line or point
        if (new Set(triangle).size === 3) {
            triangles.push(triangle);
        }
    }

    return { vertices, triangles };
};

// helpers - xml
const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';

const escapeXml = (text: string): string =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const createModelXml = (
    name: string,
    position: string,
    vertices: string[],
    triangles: string[],
    colors: string[]
): string =>
    `${XML_HEADER}
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:slic3rpe="http://schemas.slic3r.org/3mf/2017/06">
<metadata name="slic3rpe:Version3mf">1</metadata>
<resources>
<basematerials id="1">${colors.map((color) => `<base name="${color}" displaycolor="${color}"/>`).join('')}</basematerials>
<object id="2" type="model" name="${name}" pid="1" pindex="0"><mesh>
<vertices>${vertices.join('\n')}</vertices>
<triangles>${triangles.join('\n')}</triangles>
</mesh></object>
</resources>
<build><item objectid="2" transform="1 0 0 0 1 0 0 0 1 ${position}"/></build>
</model>`;

const createPrusaConfigXml = (name: string, volumes: string[]): string =>
    `${XML_HEADER}
<config><object id="2" instances_count="1"><metadata type="object" key="name" value="${name}"/>${volumes.join('')}</object></config>`;

const CONTENT_TYPES_XML = `${XML_HEADER}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
<Default Extension="config" ContentType="text/xml"/>
</Types>`;

const RELS_XML = `${XML_HEADER}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>`;
