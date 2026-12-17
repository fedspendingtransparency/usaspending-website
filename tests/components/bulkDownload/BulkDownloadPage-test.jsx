/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import IsMobileContext from 'context/IsMobileContext';
import BulkDownloadPage from 'components/bulkDownload/BulkDownloadPage';

/* eslint-disable react/display-name, react/prop-types */
jest.mock('components/sharedComponents/PageWrapper', () => ({ children }) => <div>{children}</div>);
jest.mock('components/bulkDownload/DownloadInfoSection', () => () => <div />);
jest.mock('components/bulkDownload/MetadataDownload', () => () => <div data-testid="metadata" />);
jest.mock('components/bulkDownload/awards/AwardsUserSelections', () => () => <div data-testid="award-selections" />);
jest.mock('components/bulkDownload/accounts/AccountUserSelections', () => () => <div data-testid="account-selections" />);
jest.mock('components/bulkDownload/archive/AwardDataArchiveUserSelections', () => ({ filters, results }) => (
    <div data-testid="archive-selections">
        <span data-testid="selections-fy">{filters.fy}</span>
        <span data-testid="selections-results">{results.length}</span>
    </div>
));
jest.mock('containers/bulkDownload/awards/AwardDataContainer', () => ({ clickedDownload }) => (
    <button type="button" data-testid="award-data" onClick={clickedDownload}>download</button>
));
jest.mock('containers/bulkDownload/accounts/AccountDataContainer', () => ({ clickedDownload }) => (
    <button type="button" data-testid="account-data" onClick={clickedDownload}>download</button>
));
jest.mock('containers/bulkDownload/archive/AwardDataArchiveContainer', () => ({
    filters, setFilters, results, setResults
}) => (
    <div data-testid="archive-data">
        <span data-testid="archive-agency">{filters.agency.id}</span>
        <span data-testid="archive-type">{filters.type.name}</span>
        <span data-testid="archive-results">{results.length}</span>
        <button type="button" onClick={() => setFilters({ ...filters, fy: '2020' })}>set-filters</button>
        <button type="button" onClick={() => setResults([{ id: 1 }])}>set-results</button>
    </div>
));
jest.mock('containers/bulkDownload/modal/BulkDownloadModalContainer', () => ({ mounted, hideModal }) => (
    <div data-testid="modal" data-mounted={String(mounted)}>
        <button type="button" onClick={hideModal}>close</button>
    </div>
));

const activeDownload = { download: { expectedUrl: 'file.zip', showCollapsedProgress: false } };
const collapsedDownload = { download: { expectedUrl: '', showCollapsedProgress: true } };
const noDownload = { download: { expectedUrl: '', showCollapsedProgress: false } };

const renderPage = (props = {}, context = { isMedium: false }) => {
    const defaults = {
        dataType: 'awards',
        bulkDownload: noDownload,
        startAwardDownload: jest.fn(),
        startAccountDownload: jest.fn()
    };
    const ui = (p) => (
        <IsMobileContext.Provider value={context}>
            <BulkDownloadPage {...defaults} {...p} />
        </IsMobileContext.Provider>
    );
    const utils = render(ui(props));
    return {
        ...utils,
        ...defaults,
        ...props,
        rerenderWith: (next) => utils.rerender(ui({ ...props, ...next }))
    };
};

const modalMounted = () => screen.getByTestId('modal').getAttribute('data-mounted');

describe('BulkDownloadPage', () => {
    describe('content by dataType', () => {
        it('renders award content and selections for awards', () => {
            renderPage({ dataType: 'awards' });
            expect(screen.getByTestId('award-data')).toBeInTheDocument();
            expect(screen.getByTestId('award-selections')).toBeInTheDocument();
        });

        it('falls back to award content for an unknown dataType', () => {
            renderPage({ dataType: 'nonsense' });
            expect(screen.getByTestId('award-data')).toBeInTheDocument();
        });

        it('renders account content and selections for accounts', () => {
            renderPage({ dataType: 'accounts' });
            expect(screen.getByTestId('account-data')).toBeInTheDocument();
            expect(screen.getByTestId('account-selections')).toBeInTheDocument();
        });

        it('renders archive content and selections for award_data_archive', () => {
            renderPage({ dataType: 'award_data_archive' });
            expect(screen.getByTestId('archive-data')).toBeInTheDocument();
            expect(screen.getByTestId('archive-selections')).toBeInTheDocument();
        });

        it('renders metadata download without a selections panel', () => {
            renderPage({ dataType: 'dataset_metadata' });
            expect(screen.getByTestId('metadata')).toBeInTheDocument();
            expect(screen.queryByTestId('award-selections')).not.toBeInTheDocument();
            expect(screen.queryByTestId('account-selections')).not.toBeInTheDocument();
            expect(screen.queryByTestId('archive-selections')).not.toBeInTheDocument();
        });
    });

    describe('layout', () => {
        it('hides the selections panel on medium screens', () => {
            renderPage({ dataType: 'awards' }, { isMedium: true });
            expect(screen.queryByTestId('award-selections')).not.toBeInTheDocument();
        });

        it('shows the selections panel on larger screens', () => {
            renderPage({ dataType: 'awards' }, { isMedium: false });
            expect(screen.getByTestId('award-selections')).toBeInTheDocument();
        });
    });

    describe('starting a download', () => {
        it('calls startAwardDownload for awards only', () => {
            const { startAwardDownload, startAccountDownload } = renderPage({ dataType: 'awards' });
            fireEvent.click(screen.getByTestId('award-data'));
            expect(startAwardDownload).toHaveBeenCalledTimes(1);
            expect(startAccountDownload).not.toHaveBeenCalled();
        });

        it('calls startAccountDownload for accounts only', () => {
            const { startAwardDownload, startAccountDownload } = renderPage({ dataType: 'accounts' });
            fireEvent.click(screen.getByTestId('account-data'));
            expect(startAccountDownload).toHaveBeenCalledTimes(1);
            expect(startAwardDownload).not.toHaveBeenCalled();
        });
    });

    describe('modal lifecycle', () => {
        it('is not mounted initially', () => {
            renderPage({ bulkDownload: activeDownload });
            expect(modalMounted()).toBe('false');
        });

        it('mounts after a click when a download is active', () => {
            renderPage({ bulkDownload: activeDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            expect(modalMounted()).toBe('true');
        });

        it('stays mounted when only the collapsed progress bar is showing', () => {
            renderPage({ bulkDownload: collapsedDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            expect(modalMounted()).toBe('true');
        });

        it('is not mounted after a click when there is no download in progress', () => {
            renderPage({ bulkDownload: noDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            expect(modalMounted()).toBe('false');
        });

        it('mounts once the download state arrives after the click', () => {
            const { rerenderWith } = renderPage({ bulkDownload: noDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            expect(modalMounted()).toBe('false');
            rerenderWith({ bulkDownload: activeDownload });
            expect(modalMounted()).toBe('true');
        });

        it('closes when the download state is cleared', () => {
            const { rerenderWith } = renderPage({ bulkDownload: activeDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            expect(modalMounted()).toBe('true');
            rerenderWith({ bulkDownload: noDownload });
            expect(modalMounted()).toBe('false');
        });

        it('closes when the modal calls hideModal', () => {
            renderPage({ bulkDownload: activeDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            fireEvent.click(screen.getByText('close'));
            expect(modalMounted()).toBe('false');
        });

        it('reopens when download is clicked again after being closed', () => {
            renderPage({ bulkDownload: activeDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            fireEvent.click(screen.getByText('close'));
            expect(modalMounted()).toBe('false');

            fireEvent.click(screen.getByTestId('award-data'));

            expect(modalMounted()).toBe('true');
        });

        it('mounts after an account download click when a download is active', () => {
            const { startAccountDownload } = renderPage({ dataType: 'accounts', bulkDownload: activeDownload });
            expect(modalMounted()).toBe('false');

            fireEvent.click(screen.getByTestId('account-data'));

            expect(startAccountDownload).toHaveBeenCalledTimes(1);
            expect(modalMounted()).toBe('true');
        });

        it('does not reopen by itself after being closed', () => {
            const { rerenderWith } = renderPage({ bulkDownload: activeDownload });
            fireEvent.click(screen.getByTestId('award-data'));
            fireEvent.click(screen.getByText('close'));
            rerenderWith({ bulkDownload: { download: { expectedUrl: 'other.zip', showCollapsedProgress: true } } });
            expect(modalMounted()).toBe('false');
        });
    });

    describe('award data archive state', () => {
        it('passes default filters and empty results down', () => {
            renderPage({ dataType: 'award_data_archive' });
            expect(screen.getByTestId('archive-agency')).toHaveTextContent('all');
            expect(screen.getByTestId('archive-type')).toHaveTextContent('contracts');
            expect(screen.getByTestId('archive-results')).toHaveTextContent('0');
        });

        it('shares updated filters and results with the selections panel', () => {
            renderPage({ dataType: 'award_data_archive' });
            fireEvent.click(screen.getByText('set-filters'));
            fireEvent.click(screen.getByText('set-results'));
            expect(screen.getByTestId('selections-fy')).toHaveTextContent('2020');
            expect(screen.getByTestId('selections-results')).toHaveTextContent('1');
        });
    });
});
