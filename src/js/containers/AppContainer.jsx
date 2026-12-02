/**
 * AppContainer.jsx
 * Created by Emily Gullo 9/26/2016
 **/

import React, { useEffect, Suspense } from 'react';
import { createStore, applyMiddleware } from 'redux';
import { Provider } from 'react-redux';
import perflogger from 'redux-perf-middleware';
import globalConstants from '../GlobalConstants';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router';
import { ErrorBoundary } from "react-error-boundary";

import storeSingleton from 'redux/storeSingleton';
import WithUrlListener from 'containers/WithUrlListener';
import reducers from 'redux/reducers/index';
import lastActionMiddleware from 'redux/middleware/lastActionMiddleware';

import { LoadingWrapper as Loading } from 'components/sharedComponents/Loading';
import MobileMessage from 'components/sharedComponents/MobileMessage';

import '_global.scss';

import { LoadingWrapper as Loading } from '../components/sharedComponents/Loading';
import MobileMessage from '../components/sharedComponents/MobileMessage';
import '../../_scss/_global.scss';
import { routes } from './router/RouterRoutes';
import ErrorPage from '../components/errorPage/ErrorPage';

let devExtension;
let store;
if (globalConstants.QAT) {
    // only enable Redux debugging in qat mode
    devExtension = window.__REDUX_DEVTOOLS_EXTENSION__ ? window.__REDUX_DEVTOOLS_EXTENSION__({ trace: true, traceLimit: 25 }) : undefined;
}

if (globalConstants.PERF_LOG) {
    // enable performance logging
    const createStoreWithMiddleware = applyMiddleware(lastActionMiddleware, perflogger)(createStore);
    store = createStoreWithMiddleware(reducers, devExtension);
}
else {
    const createStoreWithMiddleware = applyMiddleware(lastActionMiddleware)(createStore);
    store = createStoreWithMiddleware(reducers, {}, devExtension);
}

// hold a reference to the store from the store singleton
storeSingleton.setStore(store);

const ScrollToTop = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        if (window?.history?.scrollRestoration) {
            window.history.scrollRestoration = 'manual';
        }
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return null;
};

const ErrorFallback = ({ resetErrorBoundary }) => (
    <ErrorPage
        title="Something went wrong."
        heading="Sorry, something unexpected happened on this page"
        resetErrorBoundary={resetErrorBoundary}
        showResetErrorBoundary />
);

const AppContainer = () => (
    <Provider store={store}>
        <BrowserRouter>
            <Suspense fallback={<Loading isLoading includeHeader includeFooter />}>
                <ScrollToTop />
                <ErrorBoundary FallbackComponent={ErrorFallback}>
                    <Routes>
                        {routes.filter((route) => !route.hide).map(({ path, component }) => {
                            const Component = (routerProps) => WithUrlListener(component, routerProps);
                            return (
                                <Route
                                    caseSensitive
                                    path={path}
                                    element={<Component />}
                                    key={path} />
                            );
                        }
                        )}
                    </Routes>
                    {window.outerWidth < 768 && <MobileMessage />}
                </ErrorBoundary>
            </Suspense>
        </BrowserRouter>
    </Provider>
);

export default AppContainer;
