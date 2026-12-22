/**
 * @jest-environment jsdom
 *
 * useSmartAssistAccess-test.jsx
 * Created by Nick Torres 12/22/2026
 */

import React from 'react';
import { createStore } from 'redux';
import { act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import reducer from '../../src/js/redux/reducers/index';
import { render, screen, waitFor } from '../testResources/test-utils';
import useSmartAssistAccess, { revokeSmartAssistAccess } from '../../src/js/hooks/useSmartAssistAccess';

// a getter, so each test can switch QAT on
const mockEnv = { qat: false };
jest.mock('GlobalConstants', () => ({
    __esModule: true,
    get QAT() {
        return mockEnv.qat;
    },
    default: { API: 'http://api.test/' }
}));

const KEY = 'usaspending-smart-assist-key';

const Probe = () => {
    const { hasAccess, isChecking } = useSmartAssistAccess();
    return <div data-testid="probe">{`${hasAccess}|${isChecking}`}</div>;
};

describe('useSmartAssistAccess', () => {
    let store;
    let client;

    const renderProbe = () => render(
        <QueryClientProvider client={client}>
            <Probe />
        </QueryClientProvider>,
        { store }
    );
    const flag = () => store.getState().searchView.smartAssistIsVisible;

    beforeEach(() => {
        mockEnv.qat = false;
        window.sessionStorage.clear();
        global.fetch = jest.fn(() => Promise.resolve({ status: 204 }));
        store = createStore(reducer);
        client = new QueryClient();
    });

    it('has no access, and makes no request, without a key', () => {
        renderProbe();
        expect(screen.getByTestId('probe')).toHaveTextContent('false|false');
        expect(global.fetch).not.toHaveBeenCalled();
        expect(flag()).toBe(false);
    });

    it('reports checking, then access, and sets the redux flag, once the API accepts the key', async () => {
        window.sessionStorage.setItem(KEY, 'abc123');
        renderProbe();

        expect(screen.getByTestId('probe')).toHaveTextContent('false|true');
        await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('true|false'));
        expect(flag()).toBe(true);
    });

    it('has no access, and clears the key, when the API rejects it', async () => {
        window.sessionStorage.setItem(KEY, 'bad');
        global.fetch = jest.fn(() => Promise.resolve({ status: 401 }));
        renderProbe();

        await waitFor(() => expect(window.sessionStorage.getItem(KEY)).toBeNull());
        expect(screen.getByTestId('probe')).toHaveTextContent('false|false');
        expect(flag()).toBe(false);
    });

    it('has no access, and keeps the key, when the check fails for another reason', async () => {
        window.sessionStorage.setItem(KEY, 'abc123');
        global.fetch = jest.fn(() => Promise.resolve({ status: 503 }));
        renderProbe();

        await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('false|false'));
        expect(window.sessionStorage.getItem(KEY)).toBe('abc123');
        expect(flag()).toBe(false);
    });

    it('has access on QAT without a key, and loses it once the API rejects the key', async () => {
        mockEnv.qat = true;
        renderProbe();
        expect(screen.getByTestId('probe')).toHaveTextContent('true|false');
        expect(global.fetch).not.toHaveBeenCalled();

        act(() => {
            revokeSmartAssistAccess(client);
        });
        await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('false|false'));
        expect(flag()).toBe(false);
    });

    it('loses access and turns the redux flag off when access is revoked later', async () => {
        window.sessionStorage.setItem(KEY, 'abc123');
        renderProbe();
        await waitFor(() => expect(flag()).toBe(true));

        act(() => {
            revokeSmartAssistAccess(client);
        });

        await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('false|false'));
        expect(flag()).toBe(false);
        expect(window.sessionStorage.getItem(KEY)).toBeNull();
    });
});
