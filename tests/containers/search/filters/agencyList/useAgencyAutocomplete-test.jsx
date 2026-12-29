/**
 * @jest-environment jsdom
 *
 * useAgencyAutocomplete-test.jsx
 */

import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import useAgencyAutocomplete from 'containers/search/filters/agencyList/useAgencyAutocomplete';
import { fetchAwardingAgencies, fetchFundingAgencies } from 'helpers/searchHelper';

jest.mock('helpers/searchHelper', () => ({
    fetchAwardingAgencies: jest.fn(),
    fetchFundingAgencies: jest.fn()
}));

const createWrapper = () => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } }
    });

    // eslint-disable-next-line react/display-name,react/prop-types
    return ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
};

const mockResponse = (results) => ({
    promise: Promise.resolve({ data: { results } }),
    cancel: jest.fn()
});

const toptier = (id, name, abbreviation = '') => ({
    id,
    toptier_flag: true,
    toptier_agency: { name, abbreviation },
    subtier_agency: { name, abbreviation }
});

const subtier = (id, name, abbreviation, parentName, parentAbbreviation) => ({
    id,
    toptier_flag: false,
    toptier_agency: { name: parentName, abbreviation: parentAbbreviation },
    subtier_agency: { name, abbreviation }
});

const defense = toptier(1, 'Department of Defense', 'DOD');
const dla = subtier(2, 'Defense Logistics Agency', 'DLA', 'Department of Defense', 'DOD');

const renderUseAgencyAutocomplete = (agencyType, searchText, selectedAgencies = new Set()) =>
    renderHook(
        () => useAgencyAutocomplete(agencyType, searchText, selectedAgencies),
        { wrapper: createWrapper() }
    );

describe('useAgencyAutocomplete', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('fetching', () => {
        it('does not fetch when the search text is shorter than 3 characters', () => {
            const { result } = renderUseAgencyAutocomplete('Awarding', 'de');

            expect(fetchAwardingAgencies).not.toHaveBeenCalled();
            expect(fetchFundingAgencies).not.toHaveBeenCalled();
            expect(result.current.agencies).toEqual([]);
            expect(result.current.noResults).toBe(false);
        });

        it('uses the awarding endpoint with search_text and limit', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.isSuccess).toBe(true));
            expect(fetchAwardingAgencies).toHaveBeenCalledWith({ search_text: 'defense', limit: 20 });
            expect(fetchFundingAgencies).not.toHaveBeenCalled();
        });

        it('uses the funding endpoint for the Funding agency type', async () => {
            fetchFundingAgencies.mockReturnValue(mockResponse([defense]));

            const { result } = renderUseAgencyAutocomplete('Funding', 'defense');

            await waitFor(() => expect(result.current.isSuccess).toBe(true));
            expect(fetchFundingAgencies).toHaveBeenCalledWith({ search_text: 'defense', limit: 20 });
            expect(fetchAwardingAgencies).not.toHaveBeenCalled();
        });

        it('reports isLoading while the request is pending', () => {
            fetchAwardingAgencies.mockReturnValue({ promise: new Promise(() => {}), cancel: jest.fn() });

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            expect(result.current.isLoading).toBe(true);
            expect(result.current.agencies).toEqual([]);
            expect(result.current.noResults).toBe(false);
        });

        it('cancels the request when the query is aborted', async () => {
            const cancel = jest.fn();
            fetchAwardingAgencies.mockReturnValue({ promise: new Promise(() => {}), cancel });

            const { unmount } = renderUseAgencyAutocomplete('Awarding', 'defense');
            await waitFor(() => expect(fetchAwardingAgencies).toHaveBeenCalled());
            unmount();

            await waitFor(() => expect(cancel).toHaveBeenCalled());
        });

        it('clears agencies when the search text shrinks below 3 characters', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense]));

            const { result, rerender } = renderHook(
                ({ text }) => useAgencyAutocomplete('Awarding', text, new Set()),
                { wrapper: createWrapper(), initialProps: { text: 'defense' } }
            );
            await waitFor(() => expect(result.current.agencies.length).toBe(1));

            rerender({ text: 'de' });

            expect(result.current.agencies).toEqual([]);
            expect(result.current.noResults).toBe(false);
        });
    });

    describe('formatting', () => {
        it('formats toptier and subtier agencies and lists toptier first', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([dla, defense]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.agencies.length).toBe(2));
            expect(result.current.agencies[0]).toEqual({
                title: 'Department of Defense (DOD)',
                data: { ...defense, agencyType: 'toptier' }
            });
            expect(result.current.agencies[1]).toEqual({
                title: 'Defense Logistics Agency (DLA)',
                subtitle: 'Sub-Agency of Department of Defense (DOD)',
                data: { ...dla, agencyType: 'subtier' }
            });
        });

        it('omits the abbreviation parentheses when an agency has none', async () => {
            const noAbbr = toptier(5, 'Defense Commission');
            fetchAwardingAgencies.mockReturnValue(mockResponse([noAbbr]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.agencies.length).toBe(1));
            expect(result.current.agencies[0].title).toBe('Defense Commission ');
        });

        it('sorts each group alphabetically by title', async () => {
            const zeta = toptier(3, 'Defense Zeta');
            const alpha = toptier(4, 'Defense Alpha');
            const subZ = subtier(6, 'Defense Zulu Office', '', 'Department of Defense', 'DOD');
            const subA = subtier(7, 'Defense Alpha Office', '', 'Department of Defense', 'DOD');
            fetchAwardingAgencies.mockReturnValue(mockResponse([subZ, zeta, subA, alpha]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.agencies.length).toBe(4));
            expect(result.current.agencies.map((a) => a.data.id)).toEqual([4, 3, 7, 6]);
        });

        it('limits the suggestions to 10', async () => {
            const many = Array.from({ length: 15 }, (_, i) =>
                toptier(i + 1, `Agency ${String(i).padStart(2, '0')}`));
            fetchAwardingAgencies.mockReturnValue(mockResponse(many));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'agency');

            await waitFor(() => expect(result.current.agencies.length).toBe(10));
        });

        it('keeps the API order for FEMA searches', async () => {
            const region = subtier(8, 'FEMA Region 1', 'FEMA', 'Department of Homeland Security', 'DHS');
            const fema = toptier(9, 'Federal Emergency Management Agency', 'FEMA');
            fetchAwardingAgencies.mockReturnValue(mockResponse([region, fema]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'fema');

            await waitFor(() => expect(result.current.agencies.length).toBe(2));
            expect(result.current.agencies.map((a) => a.data.id)).toEqual([8, 9]);
        });

        it('only returns records that match the search text', async () => {
            const energy = toptier(10, 'Department of Energy', 'DOE');
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense, energy]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'energy');

            await waitFor(() => expect(result.current.agencies.length).toBe(1));
            expect(result.current.agencies[0].data.id).toBe(10);
        });
    });

    describe('selected agencies', () => {
        it('excludes toptier agencies that are already selected', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense, dla]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense', new Set(['1_toptier']));

            await waitFor(() => expect(result.current.agencies.length).toBe(1));
            expect(result.current.agencies[0].data.id).toBe(2);
        });

        it('excludes subtier agencies that are already selected', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense, dla]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense', new Set(['2_subtier']));

            await waitFor(() => expect(result.current.agencies.length).toBe(1));
            expect(result.current.agencies[0].data.id).toBe(1);
        });

        it('updates the suggestions when selectedAgencies changes', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense, dla]));

            const { result, rerender } = renderHook(
                ({ selected }) => useAgencyAutocomplete('Awarding', 'defense', selected),
                { wrapper: createWrapper(), initialProps: { selected: new Set() } }
            );
            await waitFor(() => expect(result.current.agencies.length).toBe(2));

            rerender({ selected: new Set(['1_toptier']) });

            await waitFor(() => expect(result.current.agencies.length).toBe(1));
        });
    });

    describe('noResults', () => {
        it('is true when the API returns no records', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.noResults).toBe(true));
            expect(result.current.agencies).toEqual([]);
        });

        it('is true when no records match the search text', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'zzzz');

            await waitFor(() => expect(result.current.noResults).toBe(true));
            expect(result.current.agencies).toEqual([]);
        });

        it('is true when every match is already selected', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense', new Set(['1_toptier']));

            await waitFor(() => expect(result.current.noResults).toBe(true));
        });

        it('is true when the request fails', async () => {
            fetchAwardingAgencies.mockReturnValue({
                promise: Promise.reject(new Error('boom')),
                cancel: jest.fn()
            });

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.noResults).toBe(true));
            expect(result.current.isError).toBe(true);
            expect(result.current.agencies).toEqual([]);
        });

        it('is false when there are suggestions', async () => {
            fetchAwardingAgencies.mockReturnValue(mockResponse([defense]));

            const { result } = renderUseAgencyAutocomplete('Awarding', 'defense');

            await waitFor(() => expect(result.current.agencies.length).toBe(1));
            expect(result.current.noResults).toBe(false);
        });
    });
});
