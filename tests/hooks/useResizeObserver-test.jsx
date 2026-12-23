/**
 * @jest-environment jsdom
 *
 * useResizeObserver-test.jsx
 */

import { renderHook } from '@testing-library/react';

import useResizeObserver from '../../src/js/hooks/useResizeObserver';

let observers;

beforeEach(() => {
    observers = [];

    // jsdom has no ResizeObserver, so use a stub that lets the tests trigger a resize
    window.ResizeObserver = jest.fn().mockImplementation((callback) => {
        const observer = {
            callback,
            observe: jest.fn(),
            disconnect: jest.fn()
        };
        observers.push(observer);
        return observer;
    });
});

afterEach(() => {
    document.body.innerHTML = '';
    delete window.ResizeObserver;
});

const addElement = (className) => {
    const element = document.createElement('div');
    element.className = className;
    document.body.appendChild(element);
    return element;
};

describe('useResizeObserver', () => {
    it('observes an element passed directly', () => {
        const element = addElement('target');

        renderHook(() => useResizeObserver(element, jest.fn()));

        expect(observers).toHaveLength(1);
        expect(observers[0].observe).toHaveBeenCalledWith(element);
    });

    it('observes an element found by selector', () => {
        const element = addElement('target');

        renderHook(() => useResizeObserver('.target', jest.fn()));

        expect(observers[0].observe).toHaveBeenCalledWith(element);
    });

    it('calls the callback with the element when it is resized', () => {
        const element = addElement('target');
        const onResize = jest.fn();

        renderHook(() => useResizeObserver('.target', onResize));
        observers[0].callback();

        expect(onResize).toHaveBeenCalledWith(element);
    });

    it('calls the latest callback without restarting the observer', () => {
        addElement('target');
        const first = jest.fn();
        const second = jest.fn();

        const { rerender } = renderHook(({ cb }) => useResizeObserver('.target', cb), {
            initialProps: { cb: first }
        });
        rerender({ cb: second });
        observers[0].callback();

        expect(observers).toHaveLength(1);
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);
    });

    it('restarts the observer when deps change', () => {
        addElement('target');

        const { rerender } = renderHook(({ dep }) => useResizeObserver('.target', jest.fn(), [dep]), {
            initialProps: { dep: 1 }
        });
        rerender({ dep: 1 });
        expect(observers).toHaveLength(1);

        rerender({ dep: 2 });
        expect(observers).toHaveLength(2);
        expect(observers[0].disconnect).toHaveBeenCalled();
    });

    it('disconnects on unmount', () => {
        addElement('target');

        const { unmount } = renderHook(() => useResizeObserver('.target', jest.fn()));
        unmount();

        expect(observers[0].disconnect).toHaveBeenCalled();
    });

    it('does nothing when the element is not found', () => {
        renderHook(() => useResizeObserver('.missing', jest.fn()));

        expect(observers).toHaveLength(0);
    });

    it('does nothing when ResizeObserver is not supported', () => {
        delete window.ResizeObserver;
        addElement('target');

        expect(() => renderHook(() => useResizeObserver('.target', jest.fn()))).not.toThrow();
    });
});
