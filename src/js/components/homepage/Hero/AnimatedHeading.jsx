/**
 * AnimatedHeading.jsx
 * Created by Andrea Blackwell 03/22
 */

import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

const wordPairs = [['Explore', 'by industry', 75], ['Search', 'by agency', 75], ['Track', 'over time', 75], ['Download', 'to communities', 0], ['Analyze', 'by recipient', 75]];

// Fisher-Yates shuffle; returns a new array and leaves the input untouched
const shuffle = (array) => {
    const result = [...array];
    let currentIndex = result.length;

    // While there remain elements to shuffle.
    while (currentIndex !== 0) {
        // Pick a remaining element.
        const randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;

        // And swap it with the current element.
        [result[currentIndex], result[randomIndex]] = [result[randomIndex], result[currentIndex]];
    }

    return result;
};

const pauseAll = (isPaused) => {
    const state = isPaused ? 'paused' : 'running';

    document.querySelectorAll('.phrase__intro__item span').forEach((item) => {
        item.style.animationPlayState = state;
    });

    document.querySelectorAll('.phrase__end__item span').forEach((item) => {
        item.style.animationPlayState = state;
    });

    ['.phrase__intro__item', '.phrase__static__item', '.phrase__end__item', '.landing-phrase'].forEach((selector) => {
        const element = document.querySelector(selector);
        if (element) {
            element.style.animationPlayState = state;
        }
    });
};

// startMainAnimation doesn't include the initial phrase transition, only the main rotation
const startMainAnimation = () => {
    document.querySelector('.phrase__intro__item .entrance__item')?.classList.add('phrase__intro__item--entrance');
    document.querySelector('.phrase__intro__item .rotating__items')?.classList.add('phrase__intro__item--rotation');

    document.querySelector('.phrase__end__item .entrance__item')?.classList.add('phrase__end__item--entrance');
    document.querySelector('.phrase__end__item .rotating__items')?.classList.add('phrase__end__item--rotation');
    const phrase = document.querySelector('.phrase');
    phrase.style.visibility = 'visible';
    const clonedNode = phrase.cloneNode(true);
    phrase.parentNode.replaceChild(clonedNode, phrase);
};

// restartPhraseAnimation includes the initial phrase transition and the main rotation
const restartPhraseAnimation = () => {
    document.querySelector('.phrase__intro__item')?.classList.remove('phrase--exit-animation');
    document.querySelector('.phrase__static__item')?.classList.remove('phrase--exit-animation');
    document.querySelector('.phrase__end__item')?.classList.remove('phrase--exit-animation');
    document.querySelector('.phrase__intro__item')?.classList.remove('phrase--entrance-animation');
    document.querySelector('.phrase__static__item')?.classList.remove('phrase--entrance-animation');
    document.querySelector('.phrase__end__item')?.classList.remove('phrase--entrance-animation');
    document.querySelector('.phrase__intro__item .entrance__item')?.classList.remove('phrase__intro__item--entrance');
    document.querySelector('.phrase__intro__item .rotating__items')?.classList.remove('phrase__intro__item--rotation');
    document.querySelector('.phrase__end__item .entrance__item')?.classList.remove('phrase__end__item--entrance');
    document.querySelector('.phrase__end__item .rotating__items')?.classList.remove('phrase__end__item--rotation');
    const phrase = document.querySelector('.phrase');
    const clonedNode = phrase.cloneNode(true);
    phrase.parentNode.replaceChild(clonedNode, phrase);
};

const restartLandingAnimation = () => {
    const landing = document.querySelector('.landing-phrase');
    landing?.classList.remove('landing-phrase--entrance-animation');
    landing?.classList.add('landing-phrase--exit-animation');
    landing.style.visibility = 'visible';
    const clonedNode = landing.cloneNode(true);
    landing.parentNode.replaceChild(clonedNode, landing);
};

const AnimatedHeading = ({ paused }) => {
    const [wordWrap, setWordWrap] = useState(false);
    const [landingCnt, setLandingCnt] = useState(0);
    const [animatedCnt, setAnimatedCnt] = useState(0);
    const [wordOrder, setWordOrder] = useState(() => shuffle(wordPairs));

    useEffect(() => {
        // Set the name of the hidden property and the change event for visibility
        let hiddenProp;
        let visibilityChange;

        if (typeof document.hidden !== 'undefined') { // Opera 12.10 and Firefox 18 and later support
            hiddenProp = 'hidden';
            visibilityChange = 'visibilitychange';
        }
        else if (typeof document.msHidden !== 'undefined') {
            hiddenProp = 'msHidden';
            visibilityChange = 'msvisibilitychange';
        }
        else if (typeof document.webkitHidden !== 'undefined') {
            hiddenProp = 'webkitHidden';
            visibilityChange = 'webkitvisibilitychange';
        }

        // If the page is hidden, pause the animation;
        // if the page is shown, restart it
        const handleVisibilityChange = () => {
            if (document[hiddenProp]) {
                pauseAll(true);
            }
            else {
                restartLandingAnimation();
                restartPhraseAnimation();
                setLandingCnt((prevState) => prevState + 1);
            }
        };

        document.addEventListener(visibilityChange, handleVisibilityChange, false);
        return () => {
            document.removeEventListener(visibilityChange, handleVisibilityChange);
        };
    }, []);

    useEffect(() => {
        pauseAll(paused);
    }, [paused]);

    // Listen for the landing phrase exit animation and trigger the rotating word animation
    useEffect(() => {
        const phraseEl = document.querySelector('.phrase');
        if (phraseEl) {
            phraseEl.style.visibility = 'hidden';
        }
        const landing = document.querySelector('.landing-phrase');
        let endPhrase;

        const handleEndPhraseEntranceEnd = () => {
            startMainAnimation();
            // reshuffle for the next cycle, batched with the animation count update
            setWordOrder((prevState) => shuffle(prevState));
            setAnimatedCnt((prevState) => prevState + 1);
        };

        const handleLandingEnd = () => {
            landing.style.visibility = 'hidden';
            document.querySelector('.phrase__intro__item')?.classList.add('phrase--entrance-animation');
            document.querySelector('.phrase__static__item')?.classList.add('phrase--entrance-animation');
            endPhrase = document.querySelector('.phrase__end__item');
            endPhrase?.classList.add('phrase--entrance-animation');
            endPhrase?.addEventListener('animationend', handleEndPhraseEntranceEnd);
        };

        landing?.addEventListener('animationend', handleLandingEnd);
        return () => {
            landing?.removeEventListener('animationend', handleLandingEnd);
            endPhrase?.removeEventListener('animationend', handleEndPhraseEntranceEnd);
        };
    }, [landingCnt]);

    // Listen for the rotating word animation and trigger the landing phrase animation
    useEffect(() => {
        const animated = document.querySelector('.phrase__end__item .rotating__items')?.lastElementChild;
        if (!animated) {
            return undefined;
        }
        let exitTimer;
        let restartTimer;
        let endPhrase;

        const handleExitEnd = () => {
            const phrase = document.querySelector('.phrase');
            if (phrase) {
                phrase.style.visibility = 'hidden';
            }
            restartLandingAnimation();
            restartTimer = setTimeout(() => {
                restartPhraseAnimation();
                setLandingCnt((prevState) => prevState + 1);
            }, 1000);
        };

        const handleAnimationStart = () => {
            exitTimer = setTimeout(() => {
                document.querySelector('.phrase__intro__item')?.classList.add('phrase--exit-animation');
                document.querySelector('.phrase__static__item')?.classList.add('phrase--exit-animation');
                endPhrase = document.querySelector('.phrase__end__item');
                endPhrase?.classList.add('phrase--exit-animation');
                endPhrase?.addEventListener('animationend', handleExitEnd);
            }, 2100);
        };

        animated.addEventListener('animationstart', handleAnimationStart);
        return () => {
            animated.removeEventListener('animationstart', handleAnimationStart);
            endPhrase?.removeEventListener('animationend', handleExitEnd);
            clearTimeout(exitTimer);
            clearTimeout(restartTimer);
        };
    }, [animatedCnt]);

    useEffect(() => {
        const handleWindowResize = () => {
            const tempEndPart = document.querySelector('.phrase__end');
            const tempStaticPart = document.querySelector('.phrase__static__item');

            // hack to center text if it goes to two lines on desktop
            // setState bails out when the value is unchanged, so no explicit comparison is needed
            setWordWrap(tempEndPart.offsetTop - tempStaticPart.offsetTop > 10);
        };

        // Layout must be measured from the DOM after mount, so this initial sync is intentional
        handleWindowResize();
        window.addEventListener('resize', handleWindowResize);
        return () => {
            window.removeEventListener('resize', handleWindowResize);
        };
    }, []);

    const rotatingText = () => (
        <div className="hero__headline">
            <h1 className="landing-phrase landing-phrase--entrance-animation">
                <div>The official source <span style={{ whiteSpace: 'nowrap' }}>of government</span> <span style={{ whiteSpace: 'nowrap' }}>spending data</span></div>
            </h1>
            <div className="phrase">
                <div className="phrase__intro">
                    <div className="phrase__intro__item">
                        <div className="entrance__item">
                            <span>{wordOrder[0][0]}&nbsp;</span>
                        </div>
                        <div className="rotating__items">
                            <span>{wordOrder[1][0]}&nbsp;</span>
                            <span>{wordOrder[2][0]}&nbsp;</span>
                            <span>{wordOrder[3][0]}&nbsp;</span>
                            <span>{wordOrder[4][0]}&nbsp;</span>
                        </div>
                    </div>
                </div>
                <div className="phrase__static__item"><span>government spending&nbsp;</span></div>
                <div className="phrase__end">
                    <div className="phrase__end__item">
                        <div className="entrance__item">
                            <span style={{ left: wordWrap ? `${wordOrder[0][2]}px` : `0` }}>{wordOrder[0][1]}</span>
                        </div>
                        <div className="rotating__items">
                            <span style={{ left: wordWrap ? `${wordOrder[1][2]}px` : `0` }}>{wordOrder[1][1]}</span>
                            <span style={{ left: wordWrap ? `${wordOrder[2][2]}px` : `0` }}>{wordOrder[2][1]}</span>
                            <span style={{ left: wordWrap ? `${wordOrder[3][2]}px` : `0` }}>{wordOrder[3][1]}</span>
                            <span style={{ left: wordWrap ? `${wordOrder[4][2]}px` : `0` }}>{wordOrder[4][1]}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (<>{rotatingText()}</>);
};

AnimatedHeading.propTypes = {
    paused: PropTypes.bool
};

export default AnimatedHeading;
