/**
 *
 * NLFeedback.jsx
 * Created by JD House 12/6/2026
 */

import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link } from 'react-router';

const NLFeedback = () => {
    const [clickedResponse, setClickedResponse] = useState('');

    const fireResponse = (type) => {
        setClickedResponse(type);
        // Google Analytics to come in future ticket
    };

    const clickedLink = () => {
        // to be completed in a later ticket
        console.log("linked click");
    };

    return (
        <div className="sidebar-body-row">
            <p className="sidebar-nl-feedback__text">Was this response helpful?</p>
            <div className="sidebar-nl-feedback__icons-container">
                <FontAwesomeIcon
                    className={`feedback__icon ${clickedResponse === 'like' ? 'active' : ''}`}
                    icon={clickedResponse === 'like' ? ['fas', 'thumbs-up'] : ['far', 'thumbs-up']}
                    onClick={() => fireResponse('like')} />
                <FontAwesomeIcon
                    className={`feedback__icon ${clickedResponse === 'dis-like' ? 'active' : ''}`}
                    icon={clickedResponse === 'dis-like' ? ['fas', 'thumbs-down'] : ['far', 'thumbs-down']}
                    onClick={() => fireResponse('dis-like')} />
            </div>
            {clickedResponse !== '' && (
                <p className="sidebar-nl-feedback__text">
                    Thank you for your response! If you’d like to provide additional input, please use
                    {' '}
                    <Link
                        to="."
                        className="sidebar-nl-feedback__link"
                        onClick={clickedLink}>
                        this brief 3-question survey
                    </Link>
                    .
                </p>
            )}
        </div>
    );
};

export default NLFeedback;
