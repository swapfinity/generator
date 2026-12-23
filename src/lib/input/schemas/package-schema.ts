import { LabelDefinitionSchema } from "#lib/input/schemas/general-schemas.ts";
import { z } from "zod";

export const packageSchema = z.array(LabelDefinitionSchema)

export type Package = z.infer<typeof packageSchema>
