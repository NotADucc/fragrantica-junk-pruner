// ==UserScript==
// @name         Fragrantica – configurable junk pruner
// @namespace    local.fragrantica.cleanup
// @version      2.2.0
// @description  Remove page elements by ID, class, or attribute, including dynamically inserted content.
// @match        https://www.fragrantica.com/perfume/*
// @match        https://fragrantica.com/perfume/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
    'use strict';

    const REMOVE_IDS = [
        { name: 'perfume-description-content', parents: 0 },
        { name: 'lang-seo-links', parents: 0 },
        { name: 'fragram-photos', parents: 1 },
        { name: 'newreview', parents: 0 },
    ];

    const REMOVE_CLASSES = [
        { name: 'vue-slider', parents: 1 },
        // { name: 'sidebar-promo', parents: 1 },
    ];

    const REMOVE_ATTRIBUTES = [
        { name: 'data-v-64fda441', parents: 2 },
    ];

    // Iframes whose surrounding .mb-6 block should be removed.
    // idIframeSPA (Where To Buy) is intentionally kept.
    const REMOVE_IFRAME_IDS = [
        'idIframeAAA',
        'idIframeMMM'
    ];


    const RULES = [
        ...REMOVE_IDS.map(({ name, parents = 0 }) => ({
            selector: `#${CSS.escape(name)}`,
            parents,
        })),
        ...REMOVE_CLASSES.map(({ name, parents = 0 }) => ({
            selector: `.${CSS.escape(name)}`,
            parents,
        })),
        ...REMOVE_ATTRIBUTES.map(({ name, parents = 0 }) => ({
            selector: `[${CSS.escape(name)}]`,
            parents,
        })),
    ];

    function removeWithAncestors(element, parents) {
        let target = element;
        for (let i = 0; i < parents; i++) {
            const parent = target.parentElement;
            // Never climb into <body> or <html>.
            if (!parent || parent === document.body || parent === document.documentElement) break;
            target = parent;
        }
        target.remove();
    }

    function applyRules(root) {
        for (const { selector, parents } of RULES) {
            if (root.matches(selector)) {
                removeWithAncestors(root, parents);
                continue;
            }
            for (const element of root.querySelectorAll(selector)) {
                removeWithAncestors(element, parents);
            }
        }
    }

    function removeUnwantedFrames(root) {
        const frames = root.matches('iframe') ? [root] : [];
        frames.push(...root.querySelectorAll('iframe'));

        for (const frame of frames) {
            if (!REMOVE_IFRAME_IDS.includes(frame.id)) continue;
            (frame.closest('.mb-6') || frame).remove();
        }
    }

    function prune(root) {
        if (!(root instanceof Element)) return;
        applyRules(root);
        removeUnwantedFrames(root);
    }

    const observer = new MutationObserver(mutations => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) prune(node);
        }
    });

    observer.observe(document, { childList: true, subtree: true });

    if (document.documentElement) prune(document.documentElement);
})();
