export type VisibilityObserver = {
	/**
	 * Calls onVisible once, when the element comes within one height of the root's visible area.
	 * @returns a function that stops watching the element
	 */
	observe: (element: Element, onVisible: () => void) => () => void;
	disconnect: () => void;
};

/**
 * Watches elements inside a scrolling root with a single IntersectionObserver.
 */
export const createVisibilityObserver = (root: Element): VisibilityObserver => {
	const callbacks = new Map<Element, () => void>();

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) {
					continue;
				}
				const onVisible = callbacks.get(entry.target);
				stopObserving(entry.target);
				onVisible?.();
			}
		},
		{ root, rootMargin: '100% 0px' }
	);

	const stopObserving = (element: Element) => {
		observer.unobserve(element);
		callbacks.delete(element);
	};

	return {
		observe: (element, onVisible) => {
			callbacks.set(element, onVisible);
			observer.observe(element);
			return () => stopObserving(element);
		},
		disconnect: () => {
			observer.disconnect();
			callbacks.clear();
		}
	};
};
