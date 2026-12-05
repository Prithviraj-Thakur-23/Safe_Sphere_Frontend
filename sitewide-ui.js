/* Lightweight page tools shared by all Safe Sphere guides. */
(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        const content = document.querySelector('main.main-content, main.main-container, main.page-container, .main-content, .main-container, .page-container, main') || document.body;
        const progress = document.createElement('div');
        progress.className = 'site-reading-progress';
        progress.setAttribute('aria-hidden', 'true');
        const progressFill = document.createElement('span');
        progress.append(progressFill);
        document.body.append(progress);

        const tools = document.createElement('aside');
        tools.className = 'site-reading-tools';
        tools.setAttribute('aria-label', 'Page tools');
        tools.innerHTML = `
            <details>
                <summary>Page tools</summary>
                <div class="site-tools-panel">
                    <label class="site-theme-control" for="siteThemeSelect">Color theme
                        <select id="siteThemeSelect" aria-label="Choose a color theme">
                            <option value="navy">Navy &amp; Mint</option>
                            <option value="emerald">Emerald Green</option>
                            <option value="dark">Dark Mode</option>
                            <option value="purple">Royal Purple</option>
                        </select>
                    </label>
                    <button type="button" data-font-step="-0.05" aria-label="Decrease text size">A−</button>
                    <button type="button" data-font-step="0.05" aria-label="Increase text size">A+</button>
                    <button type="button" data-read-aloud aria-pressed="false">▶ Listen</button>
                    <button type="button" class="site-tool-wide" data-save-guide aria-pressed="false">☆ Save this guide</button>
                    <button type="button" class="site-tool-wide" data-top>↑ Back to top</button>
                    <ol class="site-outline" aria-label="On this page"></ol>
                    <div class="site-saved-guides site-tool-wide" hidden><strong>Saved on this device</strong><ul></ul></div>
                    <p class="site-reading-status" role="status" aria-live="polite"></p>
                </div>
            </details>`;
        document.body.append(tools);

        const outline = tools.querySelector('.site-outline');
        const headings = [...content.querySelectorAll('h2, h3')]
            .filter(heading => heading.textContent.trim() && !heading.closest('header, nav, [hidden], [aria-hidden="true"]'))
            .slice(0, 18);
        headings.forEach((heading, index) => {
            if (!heading.id) {
                const base = heading.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `section-${index + 1}`;
                let id = base;
                let suffix = 2;
                while (document.getElementById(id)) id = `${base}-${suffix++}`;
                heading.id = id;
            }
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = `#${heading.id}`;
            link.textContent = heading.textContent.trim();
            link.addEventListener('click', () => tools.querySelector('details').removeAttribute('open'));
            item.append(link);
            outline.append(item);
        });
        if (headings.length < 2) outline.hidden = true;

        const status = tools.querySelector('.site-reading-status');
        const themeSelect = tools.querySelector('#siteThemeSelect');
        const allowedThemes = ['navy', 'emerald', 'dark', 'purple'];
        const setTheme = value => {
            const theme = allowedThemes.includes(value) ? value : 'navy';
            document.documentElement.setAttribute('data-theme', theme);
            themeSelect.value = theme;
            document.querySelectorAll('.theme-dropdown').forEach(select => { select.value = theme; });
            try { localStorage.setItem('safeSphereTheme', theme); } catch (_) { /* storage can be disabled */ }
        };
        let savedTheme = 'navy';
        try { savedTheme = localStorage.getItem('safeSphereTheme') || localStorage.getItem('theme') || document.documentElement.dataset.theme || 'navy'; } catch (_) { /* storage can be disabled */ }
        setTheme(savedTheme);
        themeSelect.addEventListener('change', () => setTheme(themeSelect.value));
        const themeObserver = new MutationObserver(() => {
            const activeTheme = document.documentElement.dataset.theme || 'navy';
            if (allowedThemes.includes(activeTheme) && themeSelect.value !== activeTheme) themeSelect.value = activeTheme;
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        let textScale = 1;
        try { textScale = Number(localStorage.getItem('safeSphereTextScale')) || 1; } catch (_) { /* storage can be disabled */ }
        textScale = Math.max(0.9, Math.min(1.25, textScale));
        const applyTextScale = () => {
            document.body.classList.add('site-text-large');
            document.body.style.setProperty('--reading-scale', String(textScale));
            try { localStorage.setItem('safeSphereTextScale', String(textScale)); } catch (_) { /* storage can be disabled */ }
        };
        applyTextScale();

        const saveButton = tools.querySelector('[data-save-guide]');
        const savedWrap = tools.querySelector('.site-saved-guides');
        const savedList = savedWrap.querySelector('ul');
        const pageUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        const pageTitle = content.querySelector('h1')?.textContent.trim() || document.title.replace(/\s*[|–-]\s*Safe ?Sphere.*$/i, '').trim() || 'Safe Sphere guide';
        const readSavedGuides = () => {
            try {
                const entries = JSON.parse(localStorage.getItem('safeSphereSavedGuides') || '[]');
                return Array.isArray(entries) ? entries.filter(item => {
                    if (!item || typeof item.url !== 'string' || typeof item.title !== 'string' || !item.url.startsWith('/') || item.url.startsWith('//')) return false;
                    try { return new URL(item.url, window.location.origin).origin === window.location.origin; } catch (_) { return false; }
                }).slice(0, 30) : [];
            } catch (_) { return []; }
        };
        const renderSavedGuides = () => {
            const entries = readSavedGuides();
            const isSaved = entries.some(item => item.url === pageUrl);
            saveButton.textContent = isSaved ? '★ Saved to this device' : '☆ Save this guide';
            saveButton.setAttribute('aria-pressed', String(isSaved));
            savedList.replaceChildren();
            savedWrap.hidden = entries.length === 0;
            entries.forEach(item => {
                const row = document.createElement('li');
                const link = document.createElement('a');
                link.href = item.url;
                link.textContent = item.title;
                row.append(link);
                savedList.append(row);
            });
        };
        saveButton.addEventListener('click', () => {
            const entries = readSavedGuides().filter(item => item.url !== pageUrl);
            if (!saveButton.matches('[aria-pressed="true"]')) entries.unshift({ url: pageUrl, title: pageTitle });
            try { localStorage.setItem('safeSphereSavedGuides', JSON.stringify(entries.slice(0, 30))); }
            catch (_) { status.textContent = 'Saving is unavailable in this browser.'; return; }
            renderSavedGuides();
            status.textContent = saveButton.matches('[aria-pressed="true"]') ? 'Guide saved on this device.' : 'Guide removed from saved items.';
        });
        renderSavedGuides();

        tools.querySelectorAll('[data-font-step]').forEach(button => {
            button.addEventListener('click', () => {
                textScale = Math.max(0.9, Math.min(1.25, Math.round((textScale + Number(button.dataset.fontStep)) * 100) / 100));
                applyTextScale();
                status.textContent = `Text size ${Math.round(textScale * 100)} percent`;
            });
        });

        const scrollTargets = [...new Set([content, document.scrollingElement, document.documentElement, document.body].filter(Boolean))];
        const updateProgress = () => {
            let ratio = 0;
            const scrollable = scrollTargets.find(element => element.scrollHeight > element.clientHeight + 12 && element.clientHeight > 0);
            if (scrollable) ratio = scrollable.scrollTop / (scrollable.scrollHeight - scrollable.clientHeight);
            progressFill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
        };
        scrollTargets.forEach(target => target.addEventListener('scroll', updateProgress, { passive: true }));
        window.addEventListener('resize', updateProgress, { passive: true });
        updateProgress();

        tools.querySelector('[data-top]').addEventListener('click', () => {
            const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
            if (content !== document.body && content.scrollHeight > content.clientHeight + 12) content.scrollTo({ top: 0, behavior: motion });
            else window.scrollTo({ top: 0, behavior: motion });
        });

        const listenButton = tools.querySelector('[data-read-aloud]');
        const speech = window.speechSynthesis;
        let speechQueue = [];
        let speechIndex = 0;
        const finishSpeech = (message) => {
            speechQueue = [];
            speechIndex = 0;
            listenButton.textContent = '▶ Listen';
            listenButton.setAttribute('aria-pressed', 'false');
            status.textContent = message;
        };
        if (!speech || !window.SpeechSynthesisUtterance) {
            listenButton.disabled = true;
            listenButton.title = 'Read aloud is not supported by this browser';
            listenButton.textContent = 'Listen unavailable';
        } else {
            listenButton.addEventListener('click', () => {
                if (speech.speaking || speech.pending) {
                    speech.cancel();
                    finishSpeech('Reading stopped.');
                    return;
                }
                speechQueue = [...content.querySelectorAll('h1, h2, h3, p, li')]
                    .filter(element => !element.closest('nav, header, button, [hidden], [aria-hidden="true"]'))
                    .map(element => element.textContent.trim())
                    .filter(text => text.length > 20)
                    .flatMap(text => text.match(/.{1,1200}(?:\s|$)/g) || [text]);
                if (!speechQueue.length) {
                    status.textContent = 'There is no guide text to read on this page.';
                    return;
                }
                speechIndex = 0;
                listenButton.textContent = '■ Stop';
                listenButton.setAttribute('aria-pressed', 'true');
                status.textContent = 'Reading this guide aloud.';
                const speakNext = () => {
                    if (speechIndex >= speechQueue.length) {
                        finishSpeech('Finished reading this guide.');
                        return;
                    }
                    const utterance = new SpeechSynthesisUtterance(speechQueue[speechIndex++]);
                    utterance.onend = speakNext;
                    utterance.onerror = () => finishSpeech('Read aloud stopped.');
                    speech.speak(utterance);
                };
                speakNext();
            });
        }

        window.addEventListener('pagehide', () => {
            if (speech?.speaking) speech.cancel();
        }, { once: true });
    });
})();
