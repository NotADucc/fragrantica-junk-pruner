// ==UserScript==
// @name         Fragrantica – configurable junk pruner
// @namespace    local.fragrantica.cleanup
// @version      2.7.3

// @description  Remove page elements by ID, class, attribute or content, including dynamically inserted content.
// @homepageURL	https://github.com/NotADucc/fragrantica-junk-pruner
// @updateURL    https://raw.githubusercontent.com/NotADucc/fragrantica-junk-pruner/main/fragrantica_junk_pruner.js
// @downloadURL  https://raw.githubusercontent.com/NotADucc/fragrantica-junk-pruner/main/fragrantica_junk_pruner.js
// @author       https://github.com/notaducc

// @include      /^https?:\/\/(www\.)?fragrantica\.[a-z]{2,}(\.[a-z]{2})?\/.*$/

// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
    'use strict';

    if (!/-\d+\.html$/.test(location.pathname)) return;

    const DEBUG = false;

    const REMOVE_IDS = [
        { name: 'perfume-description-content', parents: 0 },
        { name: 'lang-seo-links', parents: 0 },
        { name: 'fragram-photos', parents: 1 },
        { name: 'newreview', parents: 0 },
        { name: 'all-reviews', parents: 0 }, // makes popular fragrances less laggy
    ];

    const REMOVE_CLASSES = [
        { name: 'vue-slider', parents: 1 },
    ];

    const REMOVE_SELECTORS = [
        { selector: 'footer', parents: 0 },
    ];

    const REMOVE_ATTRIBUTES = [
        { name: 'data-v-64fda441', parents: 2 },
        { name: 'data-v-f98ac542', parents: 0 },
        { name: 'footer', parents: 0 },
        { name: 'data-freestar-ad', closest: '.fragrance-review-box', parents: 0 },
    ];

    const REMOVE_BY_TEXT = [
        { text: /^(news)$/i, closest: '.mb-6', parents: 1 },
        { text: /^(perfumers?)$/i, closest: '.mb-6', parents: 1 },
        { text: /^(Sponsored?)$/i, closest: '.mb-6', parents: 1 },
    ];

    const REMOVE_BY_LINK = [
        { href: '/news/', closest: '.mb-6', parents: 1 },
        { href: '/noses/', closest: '.mb-6', parents: 1 },
        { href: '/goto.php', parents: 2 },
    ];

    const REMOVE_IFRAME_IDS = [
        'idIframeAAA',
        'idIframeMMM',
    ];

    const RULES = [
        ...REMOVE_IDS.map(({ name, parents = 0 }) => ({ selector: `#${CSS.escape(name)}`, parents })),
        ...REMOVE_CLASSES.map(({ name, parents = 0 }) => ({ selector: `.${CSS.escape(name)}`, parents })),
        ...REMOVE_ATTRIBUTES.map(({ name, parents = 0, closest }) => ({ selector: `[${CSS.escape(name)}]`, parents, closest })),
        ...REMOVE_SELECTORS,
    ];

    function resolveTarget(el, { closest, parents = 0 }) {
        let target = closest ? el.closest(closest) : null;
        if (!target) {
            target = el;
            for (let i = 0; i < parents; i++) {
                const p = target.parentElement;
                if (!p || p === document.body || p === document.documentElement) break;
                target = p;
            }
        }
        return target;
    }

    function discard(el, rule) {
        const target = resolveTarget(el, rule);
        if (target === document.body || target === document.documentElement) return;
        if (DEBUG) target.style.outline = '3px solid red';
        else target.remove();
    }

    function applyRules(root) {
        for (const rule of RULES) {
            if (root.matches(rule.selector)) {
                discard(root, rule);
                continue;
            }
            for (const el of root.querySelectorAll(rule.selector)) discard(el, rule);
        }
    }

    function applyContentRules(root) {
        for (const rule of REMOVE_BY_TEXT) {
            for (const h of root.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')) {
                if (rule.text.test(h.textContent.trim())) discard(h, rule);
            }
        }
        for (const rule of REMOVE_BY_LINK) {
            for (const a of root.querySelectorAll(`a[href*="${rule.href}"]`)) discard(a, rule);
        }
    }

    function removeUnwantedFrames(root) {
        const frames = root.matches('iframe') ? [root] : [];
        frames.push(...root.querySelectorAll('iframe'));
        for (const frame of frames) {
            if (REMOVE_IFRAME_IDS.includes(frame.id)) discard(frame, { closest: '.mb-6' });
        }
    }

    function prune(root) {
        if (!(root instanceof Element)) return;
        applyRules(root);
        applyContentRules(root);
        removeUnwantedFrames(root);
    }

    let timer;
    function scheduleRescan() {
        clearTimeout(timer);
        timer = setTimeout(() => document.body && prune(document.body), 300);
    }

    new MutationObserver(mutations => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) prune(node);
        }
        scheduleRescan();
    }).observe(document, { childList: true, subtree: true, characterData: true });

    if (document.documentElement) prune(document.documentElement);
})();
