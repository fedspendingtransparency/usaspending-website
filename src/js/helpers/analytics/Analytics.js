/**
 * Analytics.js
 * Created by Kevin Li 2/2/18
 */

import globalConstants from '../../GlobalConstants';
import doParamsContainInitialApplicationLoadForDAPGoogleAnalytics from './doParamsContainInitialApplicationLoadForDAPGoogleAnalytics';

const Analytics = {
    _prefix: 'USAspending - ',
    _execute(...args) {
        if (this.isDAP && !globalConstants.QAT) {
            /**
             * This conditional prevents this code base from sending DAP GA pageview on application load.
             * DAP's GA scripts will send their own pageview when the app loads.
             */
            if (!doParamsContainInitialApplicationLoadForDAPGoogleAnalytics(args)) window.gas(...args);
        }
        if (this.isGA) {
            window.ga(...args);
        }
        return null;
    },
    get isDAP() {
        return Boolean(window.gas && typeof window.gas === 'function');
    },
    get isGA() {
        return Boolean(window.ga && typeof window.ga === 'function');
    },
    event(args) {
        if (!args.category || !args.action) {
            return;
        }

        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
            event: 'catch_all_event',
            event_name: args.event,
            event_category: `${this._prefix}${args.category}`,
            event_action: args.action,
            event_label: args.label || undefined,
            event_value: args.value || undefined,
            method: args.method || undefined,
            event_nonInteraction: args.nonInteraction || undefined,
            event_time_to_query: args.time_to_query || undefined,
            form_id: args.form_id
        });

        // GTM merges pushes into a persistent data model, so keys left over from this event
        // would bleed into the next one. Reset them (no `event` key, so no tags fire).
        window.dataLayer.push({
            event_name: null,
            event_category: null,
            event_action: null,
            event_label: null,
            event_value: null,
            method: null,
            event_nonInteraction: null,
            event_time_to_query: null,
            form_id: null
        });

        this._execute(
            'send',
            'event',
            `${this._prefix}${args.category}`,
            args.action,
            args.label || undefined,
            args.value || undefined,
            args.nonInteraction || undefined,
            args.time_to_query || undefined,
            args.method || undefined,
            args.form_id || undefined
        );
    },
    pageview(pathname, pagename, isInitialApplicationLoadForDAPGoogleAnalytics) {
        if (globalConstants.QAT) {
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({
                event: 'pageview',
                page: {
                    url: pathname,
                    title: pagename
                }
            });
        }
        else {
            this._execute(
                'set',
                { title: pagename }
            );
            this._execute(
                'send',
                'pageview',
                pathname,
                isInitialApplicationLoadForDAPGoogleAnalytics
            );
        }
    }
};

// no hack approaches allowed
Object.freeze(Analytics);

export default Analytics;
