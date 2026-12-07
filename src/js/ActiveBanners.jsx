const bannerContent = [
    {
        isActive: false,
        content: 'USAspending daily data refreshes will be paused temporarily starting Tuesday September 29, 2026 for planned maintenance. Daily updates are estimated to resume on October 14, 2026 at which time the data will be made current. Please contact the Service Desk at usaspending.help@fiscal.treasury.gov with any questions.',
        page: 'site wide',
        type: 'general'
    },
    {
        isActive: true,
        title: 'Warning',
        content: 'This is a warning notice.',
        page: '/temp-page', // use 'site wide' to display a banner across the entire site
        type: 'general' // three options "general", "warning", "warning-resolved"
    },
    {
        isActive: true,
        title: 'Resolved',
        content: 'This is a warning resolved notice',
        page: '/temp-page', // use 'site wide' to display a banner across the entire site
        type: 'warning-resolved' // three options "general", "warning", "warning-resolved"
    },
    {
        isActive: false,
        title: 'Site Wide Notice',
        content: 'This is a notice across the entire site',
        page: 'site wide', // use 'site wide' to display a banner across the entire site
        type: 'warning-resolved' // three options "general", "warning", "warning-resolved"
    },
    {
        isActive: true,
        title: 'Maintenance Update',
        content: 'USAspending daily data refreshes will be paused temporarily starting 12/04/2026 - 12/06/2026 for planned maintenance. Daily updates are estimated to resume on 12/07/2026 at which time the data will be made current. Please contact the Service Desk at usaspending.help@fiscal.treasury.gov with any questions.',
        page: 'site wide', // use 'site wide' to display a banner across the entire site
        type: 'general', // three options "general", "warning", "warning-resolved"
        startDate: '2026-12-01', // optional - banner will not show before this date
        endDate: '2026-12-09' // optional - banner will no longer be shown on this date
    }
];

export default bannerContent;
