import type { Attachment } from 'svelte/attachments';
import { hover } from './has-hover.svelte';

interface TooltipOptions {
	text: string;
	// shows the tooltip regardless of hover and focus
	open?: boolean;
}

let tooltipCount = 0;

/**
 * Shows a tooltip above the element while it is hovered or focused via keyboard, on devices with hover.
 * The options are read reactively, so text and open state can change while the tooltip exists.
 * The tooltip is a popover in the browser's top layer, so containers with overflow don't clip it.
 */
export const tooltip = (getOptions: () => TooltipOptions): Attachment<HTMLElement> => {
	return (anchor) => {
		const id = `tooltip-${tooltipCount++}`;
		const anchorName = `--${id}`;

		const tip = document.createElement('div');
		tip.id = id;
		tip.className = 'tooltip';
		tip.setAttribute('popover', 'manual');
		tip.setAttribute('role', 'tooltip');
		tip.style.setProperty('position-anchor', anchorName);
		document.body.append(tip);

		anchor.style.setProperty('anchor-name', anchorName);
		anchor.setAttribute('aria-describedby', id);

		let hovered = $state(false);
		let focused = $state(false);

		const onMouseEnter = () => (hovered = true);
		const onMouseLeave = () => (hovered = false);
		const onFocusIn = () => (focused = anchor.matches(':focus-visible'));
		const onFocusOut = () => (focused = false);

		anchor.addEventListener('mouseenter', onMouseEnter);
		anchor.addEventListener('mouseleave', onMouseLeave);
		anchor.addEventListener('focusin', onFocusIn);
		anchor.addEventListener('focusout', onFocusOut);

		$effect(() => {
			const { text, open = false } = getOptions();
			tip.textContent = text;

			const visible = open || (hover.present && (hovered || focused));
			if (visible !== tip.matches(':popover-open')) {
				tip.togglePopover(visible);
			}
		});

		return () => {
			anchor.removeEventListener('mouseenter', onMouseEnter);
			anchor.removeEventListener('mouseleave', onMouseLeave);
			anchor.removeEventListener('focusin', onFocusIn);
			anchor.removeEventListener('focusout', onFocusOut);
			anchor.style.removeProperty('anchor-name');
			anchor.removeAttribute('aria-describedby');
			tip.remove();
		};
	};
};
