/**
 * @jest-environment jsdom
 */

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, act, waitFor } from '@testing-library/react';

import useRequestNLSearch from 'components/search/collapsibleSidebar/useRequestNLSearch';
import { SMART_ASSIST_ACCESS_QUERY_KEY } from 'hooks/useSmartAssistAccess';

const encoder = new TextEncoder();

const mockStream = (lines, delay = 20) => {
    let sent = false;
    return {
        getReader: () => ({
            read: () => new Promise((resolve) => {
                setTimeout(() => {
                    if (sent) {
                        resolve({ done: true });
                        return;
                    }
                    sent = true;
                    resolve({ done: false, value: encoder.encode(lines.map((l) => `${JSON.stringify(l)}\n`).join('')) });
                }, delay);
            })
        })
    };
};

describe('useRequestNLSearch', () => {
    let signals;
    let starter;
    let observed;

    // `Starter` stands in for the landing widget (starts the request, then unmounts) and `Observer`
    // for the sidebar, which keeps observing the same stream
    const Starter = () => {
        starter = useRequestNLSearch('awards to Acme', 'widget');
        return null;
    };
    const Observer = ({ cleanupOnUnmount = false }) => {
        observed = useRequestNLSearch('', 'side panel', { cleanupOnUnmount });
        return null;
    };

    beforeEach(() => {
        window.sessionStorage.clear();
        signals = [];
        global.fetch = jest.fn((url, opts) => {
            signals.push(opts.signal);
            return Promise.resolve({ body: mockStream([{ type: 'search_complete', result: 'nl-hash' }]) });
        });
    });

    it('keeps the request alive when the consumer that started it unmounts', async () => {
        const client = new QueryClient();
        const ui = (showStarter) => (
            <QueryClientProvider client={client}>
                {showStarter && <Starter />}
                <Observer />
            </QueryClientProvider>
        );
        const { rerender } = render(ui(true));

        act(() => {
            starter.fetchNLSearch();
        });
        await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

        // the results view replaces the widget with a loading state while the request is in flight
        rerender(ui(false));

        await waitFor(() => expect(observed.parsedData).toEqual([{ type: 'search_complete', result: 'nl-hash' }]));
        expect(signals[0].aborted).toBe(false);
    });

    it('keeps the request alive when the starting consumer unmounts in the same update', async () => {
        const client = new QueryClient();
        const ui = (showStarter) => (
            <QueryClientProvider client={client}>
                {showStarter && <Starter />}
                <Observer />
            </QueryClientProvider>
        );
        const { rerender } = render(ui(true));

        // what the widget does on submit: the results view unmounts it in the same batch. It must not call
        // clearNLCache first: that replaces the query with one only this consumer observes, which TanStack
        // cancels when this consumer unmounts, before the observer can attach to it
        act(() => {
            starter.fetchNLSearch();
            rerender(ui(false));
        });

        await waitFor(() => expect(observed.parsedData).toEqual([{ type: 'search_complete', result: 'nl-hash' }]));
    });

    it('drops the cached stream when a consumer with cleanupOnUnmount unmounts', async () => {
        const client = new QueryClient();
        const { unmount } = render(
            <QueryClientProvider client={client}>
                <Observer cleanupOnUnmount />
            </QueryClientProvider>
        );

        act(() => {
            observed.fetchNLSearch('awards to Acme');
        });
        await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

        unmount();

        await waitFor(() => expect(client.getQueryCache().find({ queryKey: ['nl-search-stream'] })).toBeUndefined());
    });

    it('streams onto the existing results when appending, and replaces them otherwise', async () => {
        const client = new QueryClient();
        let call = 0;
        global.fetch = jest.fn(() => {
            call += 1;
            return Promise.resolve({ body: mockStream([{ type: 'search_start', search_id: `s${call}` }], 5) });
        });
        render(
            <QueryClientProvider client={client}>
                <Observer />
            </QueryClientProvider>
        );

        await act(async () => {
            await observed.fetchNLSearch('first');
        });
        expect(observed.parsedData.map((e) => e.search_id)).toEqual(['s1']);

        await act(async () => {
            await observed.fetchNLSearch('second', { append: true });
        });
        expect(observed.parsedData.map((e) => e.search_id)).toEqual(['s1', 's2']);
        expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({ query: 'second' });

        await act(async () => {
            await observed.fetchNLSearch('third');
        });
        expect(observed.parsedData.map((e) => e.search_id)).toEqual(['s3']);
    });
});
