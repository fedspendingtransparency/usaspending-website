import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import AppContainer from 'containers/AppContainer';
import { captureSmartAssistKey } from 'helpers/smartAssistKey';
import registerIcons from './registerIcons';

/**
 * babel 7 removed the ECMAScript proposals from babel-polyfill.
 * See link here for this implementation: https://babeljs.io/docs/en/v7-migration
 * Also using the transform-runtime plugin for the test env.
*/
require('core-js');
require('helpers/rafPolyfill');

registerIcons();

// move a Smart Assist key from the link into the session before the router reads the URL
captureSmartAssistKey();

// Create a QueryClient instance
const queryClient = new QueryClient({
    // log once per failed query, after retries are exhausted
    queryCache: new QueryCache({
        onError: (error, query) => {
            console.error(
                `Request failed [${query.queryKey[0]}]`,
                error.response?.data?.message ?? error.message
            );
        }
    }),
    defaultOptions: {
        queries: {
            staleTime: Infinity,
            refetchOnWindowFocus: false,
            refetchOnMount: false
        }
    }
});

const appDiv = document.getElementById('app');
const root = createRoot(appDiv);
const App = root.render(
    <QueryClientProvider client={queryClient}>
        <AppContainer />
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
    </QueryClientProvider>
);
export default App;
