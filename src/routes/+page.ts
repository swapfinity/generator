import { createDefaultLabel } from '#lib/input/schemas/general-schemas.ts';
import { decodeLabel, encodeLabel, USER_INPUT_PARAM_NAME } from '#lib/shared/utils/url-util.ts';
import { redirect } from '@sveltejs/kit';

export const load = ({ url }) => {
    const param = url.searchParams.get(USER_INPUT_PARAM_NAME);
    if (!decodeLabel(param)) {
        redirect(302, `?${USER_INPUT_PARAM_NAME}=${encodeLabel(createDefaultLabel())}`);
    }
};
