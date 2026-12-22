import { loadAllFonts, type Fonts } from '$lib/generation/general/font-utils';

let fonts = $state<Fonts | null>(null);

export const loadFonts = async (): Promise<void> => {
    if (fonts) {
        return;
    }
    fonts = await loadAllFonts();
};

export const getFonts = (): Fonts | null => fonts;
