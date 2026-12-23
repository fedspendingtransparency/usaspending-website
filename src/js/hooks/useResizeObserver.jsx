import { useEffect, useRef } from "react";

/**
 * useResizeObserver
 * - a custom hook that invokes a callback whenever the size of a DOM element changes, using the Resize Observer API.
 *   The callback is also invoked once when observation starts, since the API reports the initial size.
 * @param {string|Element} target - the element to observe, or a css selector for it. Selectors are resolved after
 * the component mounts, so they can point at elements rendered by siblings.
 * @param {function} onResize - callback function invoked with the element when its size changes
 * @param {Array} [deps=[]] - values that restart the observation when they change, which re-invokes the callback
 */
const useResizeObserver = (target, onResize, deps = []) => {
    // keeps the latest callback without restarting the observer when its identity changes
    const callbackRef = useRef(onResize);

    useEffect(() => {
        callbackRef.current = onResize;
    }, [onResize]);

    useEffect(() => {
        const element = typeof target === 'string' ? document.querySelector(target) : target;

        // Ensure we have an element to observe and the browser supports the Resize Observer API
        if (!element || !('ResizeObserver' in window)) return undefined;

        const observer = new ResizeObserver(() => callbackRef.current(element));
        observer.observe(element);

        return () => observer.disconnect();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target, ...deps]);
};

export default useResizeObserver;
