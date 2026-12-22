import type { GenerationNotifications } from "../general/notifications";
import type { LabelPart3D } from "./label-part";

export type NotificationLevel = 'INFO' | 'WARN' | 'ERROR';

export type GenerationResult = {
    parts: LabelPart3D[];
    notifications?: GenerationNotifications;
    timeSpent?: number;
};