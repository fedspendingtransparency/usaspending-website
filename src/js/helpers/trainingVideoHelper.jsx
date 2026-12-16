import React from 'react';
import DOMPurify from 'dompurify';
import linkifyHtml from 'linkify-html';

// Matches, in order of precedence: existing anchors, any other tag, and bare urls (all left untouched),
// or an m:ss / mm:ss / h:mm:ss timestamp (capture group 1), which becomes a chapter link.
const chapterRegex = /<a\b[^>]*>[\s\S]*?<\/a>|<[^>]*>|(?:https?:\/\/|www\.)[^\s<]+|\b((?:\d+:)?\d+:[0-5]\d)\b/g;

const escapeAttribute = (value) => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

// '1:02:30' -> 3750
const timestampToSeconds = (timestamp) => timestamp
    .split(':')
    .reduce((total, unit) => (total * 60) + parseInt(unit, 10), 0);

const linkChapters = (text, videoId) => {
    const hasId = videoId !== undefined && videoId !== null && videoId !== '';
    const idAttribute = hasId ? ` data-id="${escapeAttribute(videoId)}"` : '';

    return text.replace(chapterRegex, (match, timestamp) => {
        // not a timestamp: it was a tag, anchor, or url
        if (!timestamp) return match;
        return `<a class="videoChapter" role="link" tabindex="0"${idAttribute} data-time="${timestampToSeconds(timestamp)}">${timestamp}</a>`;
    });
};

// DOMPurify strips target, so it is allowed explicitly; any link that keeps a target must also get rel
const addNoopenerToTargetedLinks = (node) => {
    if (node.tagName === 'A' && node.hasAttribute('target')) {
        node.setAttribute('rel', 'noopener noreferrer');
    }
};

const sanitize = (html) => {
    DOMPurify.addHook('afterSanitizeAttributes', addNoopenerToTargetedLinks);
    try {
        return DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });
    }
    finally {
        // remove the hook so it doesn't apply to other DOMPurify users in the app
        DOMPurify.removeHook('afterSanitizeAttributes', addNoopenerToTargetedLinks);
    }
};

const parseChapters = (description, videoId) => {
    if (typeof description !== 'string' || !description) return (<div />);

    let newDescription = description
        .replaceAll('\r\n', '\n')
        .replaceAll('\n', '<br />');

    // only timestamps after the CHAPTERS heading are chapters
    const chaptersIndex = newDescription.indexOf('CHAPTERS');
    if (chaptersIndex > -1) {
        newDescription = newDescription.slice(0, chaptersIndex) +
            linkChapters(newDescription.slice(chaptersIndex), videoId);
    }

    newDescription = linkifyHtml(newDescription, { target: '_blank', rel: 'noopener noreferrer' });

    // sanitize once, at the very end, so every link (chapter and linkified) is covered
    newDescription = sanitize(newDescription);

    return (<div dangerouslySetInnerHTML={{ __html: newDescription }} />);
};

export default parseChapters;
