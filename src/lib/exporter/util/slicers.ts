export type Slicer = 'easyprint' | 'prusaslicer';

type SlicerEntry = {
    displayName: string;
    desktopOnly: boolean;
    open: (file: File) => Promise<void>;
};

// see https://slicer.printables.com/developers/import
const IMPORT_URL = 'https://slicer.printables.com/import';
const UPLOAD_TIMEOUT_MS = 30_000;

/**
 * Submits the file as a form into a new tab, which is then redirected to EasyPrint.
 * The form is submitted synchronously, so that the new tab counts as opened by the user's click.
 */
const openInEasyPrint = async (file: File): Promise<void> => {
    const files = new DataTransfer();
    files.items.add(file);

    const input = document.createElement('input');
    input.type = 'file';
    input.name = 'file';
    input.files = files.files;

    const form = document.createElement('form');
    form.method = 'post';
    form.enctype = 'multipart/form-data';
    form.action = IMPORT_URL;
    form.target = '_blank';
    form.style.display = 'none';
    form.appendChild(input);

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
};

const openInPrusaSlicer = async (file: File): Promise<void> => {
    const body = new FormData();
    body.append('file', file);

    const response = await fetch(IMPORT_URL, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body,
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS)
    });
    if (!response.ok) {
        throw new Error(`Import failed with status ${response.status}`);
    }

    const { prusaslicer_url: url } = await response.json();
    if (typeof url !== 'string' || !url.startsWith('prusaslicer://')) {
        throw new Error('Import returned no PrusaSlicer link');
    }

    const a = document.createElement('a');
    a.href = url;
    a.click();
};

export const SLICERS: Record<Slicer, SlicerEntry> = {
    easyprint: {
        displayName: 'Prusa EasyPrint',
        desktopOnly: false,
        open: openInEasyPrint
    },
    prusaslicer: {
        displayName: 'PrusaSlicer',
        desktopOnly: true,
        open: openInPrusaSlicer
    }
};

export const DEFAULT_SLICER: Slicer = 'easyprint';

export const isSlicer = (value: string | null): value is Slicer =>
    value !== null && Object.hasOwn(SLICERS, value);

// iPadOS identifies itself as a Mac, but has a touchscreen
const isMobile = (): boolean =>
    /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export const getAvailableSlicers = (): Slicer[] => {
    const mobile = isMobile();
    return (Object.keys(SLICERS) as Slicer[]).filter((key) => !mobile || !SLICERS[key].desktopOnly);
};
