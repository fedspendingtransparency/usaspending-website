/**
 * @jest-environment jsdom
 *
 * AwardDataArchiveContainer-test.jsx
 */

import React from 'react';

import { render, waitFor } from 'test-utils';
import * as BulkDownloadHelper from 'helpers/bulkDownloadHelper';
import AwardDataArchiveContainer from 'containers/bulkDownload/archive/AwardDataArchiveContainer';
import AwardDataArchiveContent from 'components/bulkDownload/archive/AwardDataArchiveContent';
import { mockAgencies, mockArchiveResponse } from '../mockData';

jest.mock('helpers/bulkDownloadHelper');
jest.mock('components/bulkDownload/archive/AwardDataArchiveContent', () => jest.fn(() => null));

// sanitizeUrl only allows https, unlike the http urls in the shared mock response
const httpsArchiveResponse = {
    monthly_files: mockArchiveResponse.monthly_files.map((file) => ({
        ...file,
        url: file.url.replace('http://', 'https://')
    }))
};

const filters = {
    agency: { id: 'all', name: 'All' },
    type: { name: 'contracts' },
    fy: '2024'
};

const resolved = (data) => ({ promise: Promise.resolve({ data }), cancel: jest.fn() });

// the props most recently passed to the (mocked) presentational component
const latestProps = () => AwardDataArchiveContent.mock.calls[AwardDataArchiveContent.mock.calls.length - 1][0];

const setup = (props = {}) => {
    const setFilters = jest.fn();
    const setResults = jest.fn();
    const utils = render(
        <AwardDataArchiveContainer
            filters={filters}
            setFilters={setFilters}
            results={[]}
            setResults={setResults}
            {...props} />
    );
    return { setFilters, setResults, ...utils };
};

beforeEach(() => {
    jest.clearAllMocks();
    BulkDownloadHelper.requestAgenciesList.mockImplementation(() => resolved({ agencies: mockAgencies }));
    BulkDownloadHelper.requestArchiveFiles.mockImplementation(() => resolved(mockArchiveResponse));
});

describe('AwardDataArchiveContainer', () => {
    it('requests the award agencies list and passes it to the content as camelCase lists', async () => {
        setup();

        expect(latestProps().agencies).toEqual({ cfoAgencies: [], otherAgencies: [] });
        await waitFor(() => {
            expect(latestProps().agencies).toEqual({
                cfoAgencies: mockAgencies.cfo_agencies,
                otherAgencies: mockAgencies.other_agencies
            });
        });
        expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalledWith({ type: 'award_agencies', agency: 0 });
    });

    it('passes empty agency lists when the agency request fails', async () => {
        BulkDownloadHelper.requestAgenciesList.mockImplementation(() => ({
            promise: Promise.reject(new Error('request failed')),
            cancel: jest.fn()
        }));

        setup();

        await waitFor(() => expect(BulkDownloadHelper.requestAgenciesList).toHaveBeenCalled());
        expect(latestProps().agencies).toEqual({ cfoAgencies: [], otherAgencies: [] });
    });

    it('requests archive files for the selected filters', async () => {
        setup({ filters: { ...filters, agency: { id: '123', name: 'Agency 1' } } });

        await waitFor(() => {
            expect(BulkDownloadHelper.requestArchiveFiles).toHaveBeenCalledWith({
                agency: '123',
                fiscal_year: 2024,
                type: 'contracts'
            });
        });
    });

    it('formats the archive files into display rows', async () => {
        BulkDownloadHelper.requestArchiveFiles.mockImplementation(() => resolved(httpsArchiveResponse));

        const { setResults } = setup();

        await waitFor(() => expect(setResults).toHaveBeenCalled());
        expect(setResults).toHaveBeenLastCalledWith([
            {
                agency: 'Mock Agency 1 (ABC)',
                fileName: 'mockFile1.zip',
                url: 'https://mockfile_full.zip/',
                fy: 'FY 1988',
                date: '12/12/1987'
            },
            {
                agency: 'Mock Agency 2 (DEF)',
                fileName: 'mockFile2.zip',
                url: 'https://mockfile_delta.zip/',
                fy: 'FY 1988',
                date: '12/18/1987'
            }
        ]);
    });

    it('marks non-https urls as not available', async () => {
        const { setResults } = setup();

        await waitFor(() => expect(setResults).toHaveBeenCalled());
        expect(setResults.mock.calls[0][0].map(({ url }) => url)).toEqual(['not available', 'not available']);
    });

    it('handles files without an acronym, fiscal year or usable url', async () => {
        BulkDownloadHelper.requestArchiveFiles.mockImplementation(() => resolved({
            monthly_files: [{
                agency_name: 'No Acronym Agency',
                agency_acronym: null,
                file_name: 'file.zip',
                updated_date: '2020-01-02',
                fiscal_year: null,
                url: 'javascript:alert(1)' // eslint-disable-line no-script-url
            }]
        }));

        const { setResults } = setup();

        await waitFor(() => expect(setResults).toHaveBeenCalled());
        expect(setResults).toHaveBeenLastCalledWith([{
            agency: 'No Acronym Agency',
            fileName: 'file.zip',
            url: 'not available',
            fy: 'N/A',
            date: '01/02/2020'
        }]);
    });

    it('does not set results when there are no archive files', async () => {
        BulkDownloadHelper.requestArchiveFiles.mockImplementation(() => resolved({ monthly_files: [] }));

        const { setResults } = setup();

        await waitFor(() => expect(BulkDownloadHelper.requestArchiveFiles).toHaveBeenCalled());
        expect(setResults).not.toHaveBeenCalled();
    });

    it('updateFilter merges the change into the previous filters', () => {
        const { setFilters } = setup();

        latestProps().updateFilter('fy', '2020');

        const updater = setFilters.mock.calls[0][0];
        expect(updater(filters)).toEqual({ ...filters, fy: '2020' });
    });
});
