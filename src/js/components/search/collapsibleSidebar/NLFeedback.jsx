/**
 *
 * NLFeedback.jsx
 * Created by JD House 12/6/2026
 */

import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link } from 'react-router';

const FEEDBACK_OPTIONS = [
    { value: 'like', label: 'Was helpful', icon: 'thumbs-up' },
    { value: 'dislike', label: 'Was not helpful', icon: 'thumbs-down' }
];

const NLFeedback = () => {
    const [clickedResponse, setClickedResponse] = useState('');

    const fireResponse = (type) => {
        setClickedResponse(type);
        // Google Analytics to come in future ticket
    };

    const clickedLink = (e) => {
        // to be completed in a later ticket
        e.preventDefault();
    };

    return (
        <div className="sidebar-body-row">
            <p className="sidebar-nl-feedback__text">Was this response helpful?</p>
            <div className="sidebar-nl-feedback__icons-container">
                {FEEDBACK_OPTIONS.map(({ value, label, icon }) => {
                    const isSelected = clickedResponse === value;
                    return (
                        <button
                            key={value}
                            type="button"
                            className="sidebar-nl-feedback__button"
                            aria-label={label}
                            aria-pressed={isSelected}
                            onClick={() => fireResponse(value)}>
                            <FontAwesomeIcon
                                aria-hidden="true"
                                className={`feedback__icon ${isSelected ? 'active' : ''}`}
                                icon={[isSelected ? 'fas' : 'far', icon]} />
                        </button>
                    );
                })}
            </div>
            <div role="status">
                {clickedResponse !== '' && (
                    <div className="sidebar-nl-feedback__message">
                        <p className="sidebar-nl-feedback__text sidebar-nl-feedback__text--inline">
                            Thank you for your response! If you&rsquo;d like to provide additional input, please use
                        </p>
                        {' '}
                        {/*  Once the survey ticket lands, use <a href={SURVEY_URL} target="_blank" rel="noopener noreferrer">. React Router's Link is meant for in-app routes. */}
                        <Link
                            to="."
                            className="sidebar-nl-feedback__link"
                            onClick={(e) => clickedLink(e)}>
                            this brief 3-question survey.
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NLFeedback;
