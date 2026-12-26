import type { GenerationNotifications } from "../general/notifications";
import type { LabelPart3D, LayoutElement } from "./label-part";

export type NotificationLevel = 'INFO' | 'WARN' | 'ERROR';

export type GenerationResult = {
    elements2D: LayoutElement[];
    parts3D: LabelPart3D[];
    notifications?: GenerationNotifications;
    timeSpent?: number;
};