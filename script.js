// =========================================================
// 1. GLOBAL THEME SYNC CONTROLLER
// =========================================================
const API_BASE_URL = 'https://safe-sphere-backend-v6sg.onrender.com';

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

function changeTheme(themeName) {
    if (!['navy', 'emerald', 'dark', 'purple'].includes(themeName)) themeName = 'navy';
    document.documentElement.setAttribute('data-theme', themeName);
    localStorage.setItem('safeSphereTheme', themeName);
    const dropdowns = document.querySelectorAll('.theme-dropdown');
    dropdowns.forEach(dropdown => dropdown.value = themeName);
}

// =========================================================
// 2. LANGUAGE TRANSLATION CONTROLLER (UPDATED FOR GLOBAL SYNC)
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Restore Theme
    const savedTheme = localStorage.getItem('safeSphereTheme') || 'navy';
    changeTheme(savedTheme);

    // 2. Restore Language UI Text
    const savedLang = localStorage.getItem('safeSphereLang') || 'en';
    const langMap = { 'en': 'ENG', 'hi': 'HIN', 'mr': 'MAR' };
    const currentLangEl = document.getElementById('currentLang');
    if(currentLangEl) currentLangEl.innerText = langMap[savedLang] || savedLang.toUpperCase();
    initGuideSearch();

    // Initialize other modules
    if (document.getElementById('newsTickerTrack')) initSafetyNewsFeed();
    if (document.getElementById('feedbackForm')) initFeedbackSystem();
    if (typeof initFileUploadListeners === 'function') initFileUploadListeners();
});

function initGuideSearch() {
    const search = document.getElementById('guideSearch');
    const cards = [...document.querySelectorAll('.safety-category-card')];
    const status = document.getElementById('guideSearchStatus');
    if (!search || !cards.length) return;
    search.addEventListener('input', () => {
        const query = search.value.trim().toLocaleLowerCase();
        let matches = 0;
        cards.forEach(card => {
            const searchable = `${card.dataset.search || ''} ${card.textContent}`.toLocaleLowerCase();
            const isMatch = !query || searchable.includes(query);
            card.hidden = !isMatch;
            if (isMatch) matches++;
        });
        if (status) status.textContent = query && matches === 0 ? 'No category matched. Try another term.' : query ? `${matches} ${matches === 1 ? 'category' : 'categories'} found.` : '';
    });
}

const langBtn = document.getElementById('langBtn');
const langMenu = document.getElementById('langMenu');

if (langBtn && langMenu) {
    // Open/Close Dropdown
    langBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        langMenu.classList.toggle('show');
    });

    // Handle Language Selection
    const langOptions = langMenu.querySelectorAll('.lang-option');
    langOptions.forEach(option => {
        option.addEventListener('click', (event) => {
            event.stopPropagation();
            
            // Get selected code ('en', 'hi', 'mr')
            const selectedCode = option.getAttribute('data-code').toLowerCase(); 
            
            // Save globally so it persists across pages
            localStorage.setItem('safeSphereLang', selectedCode);
            
            // Update the button text immediately
            const langMap = { 'en': 'ENG', 'hi': 'HIN', 'mr': 'MAR' };
            const currentLangEl = document.getElementById('currentLang');
            if(currentLangEl) currentLangEl.innerText = langMap[selectedCode] || selectedCode.toUpperCase();
            
            // Close the menu
            langMenu.classList.remove('show');
            
            // Trigger Google Translate logic
            const googleSelect = document.querySelector('.goog-te-combo');
            if (googleSelect) {
                googleSelect.value = selectedCode;
                googleSelect.dispatchEvent(new Event('change'));
            }

            // If switching back to English, clear Google's translation cookies and reload to restore original HTML
            if (selectedCode === 'en') {
                document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
                document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname}`;
                setTimeout(() => location.reload(), 200); 
            }
        });
    });

    // Click outside to close
    window.addEventListener('click', (event) => {
        if (!langMenu.contains(event.target) && !langBtn.contains(event.target)) {
            langMenu.classList.remove('show');
        }
    });
}

// =========================================================
// 3. SIDEBAR CONTROLLER
// =========================================================
const leftSidebar = document.getElementById('leftSidebar');
const overlay = document.getElementById('mobileOverlay');

function toggleSidebar() {
    if (!leftSidebar) return;
    leftSidebar.classList.toggle('open');
    if (window.innerWidth <= 768) {
        if (leftSidebar.classList.contains('open')) {
            overlay.classList.add('show');
            document.body.style.overflow = 'hidden'; 
        } else {
            overlay.classList.remove('show');
            document.body.style.overflow = ''; 
        }
    }
}

window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
        if(overlay) overlay.classList.remove('show');
        document.body.style.overflow = '';
        if(leftSidebar) leftSidebar.classList.remove('open');
    } else if (leftSidebar && !leftSidebar.classList.contains('open')) {
        document.body.style.overflow = ''; 
    }
});

// =========================================================
// 4. AI VIDEOS CAROUSEL CONTROLLER
// =========================================================
const carouselTrack = document.getElementById('aiCarousel');
const carouselCards = document.querySelectorAll('.carousel-card');
let currentIndex = 0;
let autoScrollInterval;
const carouselPagination = document.getElementById('carouselPagination');
const carouselAutoToggle = document.getElementById('carouselAutoToggle');
const carouselReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let carouselPaused = carouselReducedMotion;
let carouselUserStarted = false;

function scrollToCurrentIndex() {
    if (!carouselCards.length) return;
    const cardWidth = carouselCards[0].clientWidth;
    carouselTrack.scrollTo({ left: currentIndex * (cardWidth + 24), behavior: carouselReducedMotion ? 'auto' : 'smooth' });
    updateCarouselControls();
}

function updateCarouselControls() {
    if (!carouselPagination) return;
    [...carouselPagination.children].forEach((dot, index) => {
        dot.setAttribute('aria-current', index === currentIndex ? 'true' : 'false');
    });
}

function moveCarouselTo(index) {
    if (!carouselCards.length) return;
    currentIndex = (index + carouselCards.length) % carouselCards.length;
    scrollToCurrentIndex();
}

if (carouselPagination && carouselCards.length) {
    carouselCards.forEach((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot';
        dot.setAttribute('aria-label', `Show safety image ${index + 1} of ${carouselCards.length}`);
        dot.setAttribute('aria-current', index === 0 ? 'true' : 'false');
        dot.addEventListener('click', () => moveCarouselTo(index));
        carouselPagination.append(dot);
    });
}

function startCarousel() {
    clearInterval(autoScrollInterval);
    if (carouselPaused || document.hidden || (carouselReducedMotion && !carouselUserStarted)) return;
    autoScrollInterval = setInterval(() => {
        if (!carouselCards.length) return;
        moveCarouselTo(currentIndex + 1);
    }, 4000);
}

if (carouselTrack) {
    const carouselWrapper = carouselTrack.closest('.ai-carousel-wrapper');
    const previousButton = document.getElementById('carouselPrevious');
    const nextButton = document.getElementById('carouselNext');
    previousButton?.addEventListener('click', () => moveCarouselTo(currentIndex - 1));
    nextButton?.addEventListener('click', () => moveCarouselTo(currentIndex + 1));
    carouselAutoToggle?.addEventListener('click', () => {
        carouselPaused = !carouselPaused;
        carouselUserStarted = !carouselPaused;
        carouselAutoToggle.setAttribute('aria-pressed', String(!carouselPaused));
        carouselAutoToggle.textContent = carouselPaused ? 'Play rotation' : 'Pause rotation';
        if (carouselPaused) clearInterval(autoScrollInterval);
        else startCarousel();
    });
    carouselWrapper?.addEventListener('mouseenter', () => { clearInterval(autoScrollInterval); });
    carouselWrapper?.addEventListener('mouseleave', startCarousel);
    carouselWrapper?.addEventListener('focusin', () => clearInterval(autoScrollInterval));
    carouselWrapper?.addEventListener('focusout', event => {
        if (!carouselWrapper.contains(event.relatedTarget)) startCarousel();
    });
    carouselTrack.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); moveCarouselTo(currentIndex + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); moveCarouselTo(currentIndex - 1); }
    });
    carouselTrack.addEventListener('touchstart', () => clearInterval(autoScrollInterval), {passive: true});
    carouselTrack.addEventListener('touchend', startCarousel, {passive: true});
    carouselTrack.addEventListener('scroll', () => {
        const cardWidth = carouselCards[0]?.clientWidth || 0;
        if (!cardWidth) return;
        currentIndex = Math.max(0, Math.min(carouselCards.length - 1, Math.round(carouselTrack.scrollLeft / (cardWidth + 24))));
        updateCarouselControls();
    }, { passive: true });
    if (carouselAutoToggle) {
        carouselAutoToggle.setAttribute('aria-pressed', String(!carouselPaused));
        carouselAutoToggle.textContent = carouselPaused ? 'Play rotation' : 'Pause rotation';
    }
    startCarousel();
}

document.addEventListener('visibilitychange', () => document.hidden ? clearInterval(autoScrollInterval) : startCarousel());

// =========================================================
// 5. MODAL POPUP LOGIC
// =========================================================
const modal = document.getElementById('complaintModal');
function openModal(title, link) {
    if (modal) {
        document.getElementById('modalTitle').innerText = title;
        document.getElementById('modalLink').href = link;
        modal.classList.add('show');
    }
}
function closeModal() { if (modal) modal.classList.remove('show'); }
window.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

// =========================================================
// 6. FULL-STACK THREAT SCANNER
// =========================================================
window.switchScanTab = function(tabId) {
    document.querySelectorAll('.scan-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-pressed', 'false');
    });
    document.querySelectorAll('.scan-body').forEach(b => b.style.display = 'none');
    const selectedTab = document.getElementById('tab-' + tabId);
    const selectedBody = document.getElementById('body-' + tabId);
    if (!selectedTab || !selectedBody) return;
    selectedTab.classList.add('active');
    selectedTab.setAttribute('aria-pressed', 'true');
    selectedBody.style.display = 'block';
    const resultBox = document.getElementById('scan-result-box');
    if(resultBox) resultBox.style.display = 'none'; 
}

window.runScanner = async function() {
    const activeTabObj = document.querySelector('.scan-tab.active');
    if(!activeTabObj) return;
    const activeTab = activeTabObj.id.replace('tab-', '');
    const progress = document.getElementById('scan-progress');
    const progressBar = document.getElementById('scan-progress-bar');
    const resultBox = document.getElementById('scan-result-box');
    const resultText = document.getElementById('scan-result-text');

    if (!progress || !resultBox || !resultText) return;
    const scanButton = document.querySelector('.scan-btn');
    progress.style.display = 'block';
    resultBox.style.display = 'none';
    if (progressBar) progressBar.style.width = '30%';
    if (scanButton) { scanButton.disabled = true; scanButton.setAttribute('aria-busy', 'true'); }

    try {
        if (activeTab === 'email') {
            const emailText = document.getElementById('scan-email-input').value.trim();
            if (emailText === '') {
                alert('Please paste email content or headers to scan.'); 
                progress.style.display = 'none';
                return;
            }

            const response = await fetch(`${API_BASE_URL}/api/scan-email`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ emailText: emailText })
            });
            if (!response.ok) throw new Error(`Scan request failed (${response.status})`);
            if (progressBar) progressBar.style.width = '70%';
            const report = await response.json();
            if (!Number.isFinite(Number(report.score)) || typeof report.details !== 'string') throw new Error('Invalid scan response');
            
            if (progressBar) progressBar.style.width = '100%';
            setTimeout(() => {
                progress.style.display = 'none';
                resultBox.style.display = 'block';
                resultBox.style.borderLeftColor = report.score >= 40 ? "var(--accent-red)" : "var(--primary-blue)";
                resultText.textContent = `Threat Score: ${report.score}% (${report.riskLevel || 'Unknown'} Risk)\n\nAnalysis:\n${report.details}`;
            }, 400);

        } else if (activeTab === 'media' || activeTab === 'voice') {
            const fileInput = document.querySelector(`#body-${activeTab} input[type="file"]`);
            if (!fileInput || !fileInput.files[0]) {
                alert(`Please upload a ${activeTab === 'media' ? 'photo/video' : 'voice'} file to scan.`);
                progress.style.display = 'none';
                return;
            }

            const formData = new FormData();
            formData.append(activeTab === 'media' ? 'mediaFile' : 'voiceFile', fileInput.files[0]);

            const response = await fetch(`${API_BASE_URL}/api/scan-${activeTab}`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) throw new Error(`Scan request failed (${response.status})`);
            if (progressBar) progressBar.style.width = '70%';
            const report = await response.json();
            if (!Number.isFinite(Number(report.score)) || typeof report.details !== 'string') throw new Error('Invalid scan response');

            if (progressBar) progressBar.style.width = '100%';
            setTimeout(() => {
                progress.style.display = 'none';
                resultBox.style.display = 'block';
                resultBox.style.borderLeftColor = report.score >= 40 ? "var(--accent-red)" : "var(--primary-blue)";
                resultText.textContent = `AI Detection Score: ${report.score}% (${report.riskLevel || 'Unknown'})\n\nAnalysis:\n${report.details}`;
            }, 400);
        }
    } catch (error) {
        console.error("Scanner Error:", error);
        alert("Loading Error: Cannot connect to the AI analysis server at this moment.");
        progress.style.display = 'none';
    } finally {
        if (scanButton) { scanButton.disabled = false; scanButton.removeAttribute('aria-busy'); }
    }
}

function initFileUploadListeners() {
    document.querySelectorAll('.file-drop-area').forEach(area => {
        area.setAttribute('role', 'button');
        area.setAttribute('tabindex', '0');
        area.addEventListener('click', (event) => {
            const fileInput = area.querySelector('input[type="file"]');
            if(fileInput && event.target !== fileInput) fileInput.click();
        });
        area.addEventListener('keydown', (event) => {
            if (event.target === area && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                const fileInput = area.querySelector('input[type="file"]');
                if (fileInput) fileInput.click();
            }
        });
        
        const fileInput = area.querySelector('input[type="file"]');
        if(fileInput) {
            fileInput.addEventListener('change', (e) => {
                if(e.target.files[0]) {
                    const fileName = e.target.files[0].name;
                    const label = document.createElement('span');
                    label.textContent = `📁 Selected: ${fileName}`;
                    area.replaceChildren(label);
                    area.appendChild(e.target);
                }
            });
        }
    });
}

// =========================================================
// 7. LIVE SAFETY NEWS FEED
// =========================================================
const NEWS_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;
let safetyNewsItems = [];
let safetyNewsUpdatedAt = null;
let safetyNewsFetchedAt = 0;

function initSafetyNewsFeed() {
    const categoryFilter = document.getElementById('newsCategoryFilter');
    const searchInput = document.getElementById('newsSearch');
    const refreshButton = document.getElementById('refreshNewsButton');
    if (categoryFilter) categoryFilter.addEventListener('change', renderSafetyNewsItems);
    if (searchInput) searchInput.addEventListener('input', renderSafetyNewsItems);
    if (refreshButton) refreshButton.addEventListener('click', () => loadSafetyNews(true));
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && Date.now() - safetyNewsFetchedAt >= NEWS_REFRESH_INTERVAL_MS) loadSafetyNews(true);
    });
    window.setInterval(() => loadSafetyNews(true), NEWS_REFRESH_INTERVAL_MS);
    loadSafetyNews(true);
}

function isSafeNewsUrl(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' ? parsed.href : null;
    } catch (_) {
        return null;
    }
}

async function loadSafetyNews(forceRefresh = false) {
    const track = document.getElementById('newsTickerTrack');
    const status = document.getElementById('newsFeedStatus');
    const dateStamp = document.getElementById('newsDateStamp');
    const refreshButton = document.getElementById('refreshNewsButton');
    if (!track || (!forceRefresh && Date.now() - safetyNewsFetchedAt < NEWS_REFRESH_INTERVAL_MS)) return;

    if (status) status.textContent = 'Loading recent safety news…';
    if (refreshButton) { refreshButton.disabled = true; refreshButton.setAttribute('aria-busy', 'true'); }
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
        const response = await fetch(`${API_BASE_URL}/api/news`, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error(`News service returned ${response.status}`);
        const payload = await response.json();
        if (!payload || !Array.isArray(payload.items)) throw new Error('News response is missing its items list');
        const freshSince = Date.now() - 7 * 24 * 60 * 60 * 1000;
        safetyNewsItems = payload.items.filter(item => {
            const publishedTime = Date.parse(item?.publishedAt);
            return item && typeof item.title === 'string' && item.title.trim() &&
                typeof item.publisher === 'string' && item.publisher.trim() &&
                typeof item.category === 'string' && Number.isFinite(publishedTime) &&
                publishedTime >= freshSince && publishedTime <= Date.now() + 24 * 60 * 60 * 1000 &&
                isSafeNewsUrl(item.sourceUrl);
        }).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 40);
        safetyNewsUpdatedAt = payload.updatedAt ? new Date(payload.updatedAt) : new Date();
        safetyNewsFetchedAt = Date.now();
        if (Number.isNaN(safetyNewsUpdatedAt.getTime())) safetyNewsUpdatedAt = new Date();
        if (dateStamp) dateStamp.textContent = `Updated ${safetyNewsUpdatedAt.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`;
        renderSafetyNewsItems();
    } catch (error) {
        console.error('Failed to load safety news:', error);
        safetyNewsItems = [];
        if (track) track.replaceChildren();
        if (status) status.textContent = 'The news feed is temporarily unavailable. Please try again later.';
        if (dateStamp) dateStamp.textContent = 'Updates unavailable';
    } finally {
        window.clearTimeout(timeoutId);
        if (refreshButton) { refreshButton.disabled = false; refreshButton.removeAttribute('aria-busy'); }
    }
}

function renderSafetyNewsItems() {
    const track = document.getElementById('newsTickerTrack');
    const status = document.getElementById('newsFeedStatus');
    if (!track) return;
    const selectedCategory = document.getElementById('newsCategoryFilter')?.value || 'all';
    const query = (document.getElementById('newsSearch')?.value || '').trim().toLocaleLowerCase();
    const visibleItems = safetyNewsItems.filter(item => {
        const categoryMatches = selectedCategory === 'all' || item.category === selectedCategory;
        const textMatches = !query || `${item.title} ${item.publisher} ${item.summary || ''}`.toLocaleLowerCase().includes(query);
        return categoryMatches && textMatches;
    });

    track.replaceChildren();
    if (!visibleItems.length) {
        if (status) status.textContent = safetyNewsItems.length ? 'No stories match those filters.' : 'No recent stories are available right now.';
        return;
    }
    visibleItems.forEach(item => {
        const article = document.createElement('article');
        article.className = 'news-item';
        const top = document.createElement('div');
        top.className = 'news-card-top';
        const category = document.createElement('span');
        category.className = 'news-branch-tag';
        category.textContent = item.category;
        const published = document.createElement('time');
        published.className = 'news-time';
        const publishedDate = new Date(item.publishedAt);
        published.dateTime = Number.isNaN(publishedDate.getTime()) ? '' : publishedDate.toISOString();
        published.textContent = Number.isNaN(publishedDate.getTime()) ? 'Recently published' : publishedDate.toLocaleDateString([], { dateStyle: 'medium' });
        top.append(category, published);
        const title = document.createElement('h3');
        title.className = 'news-headline';
        title.textContent = item.title;
        article.append(top, title);
        if (item.summary) {
            const summary = document.createElement('p');
            summary.className = 'news-desc';
            summary.textContent = item.summary;
            article.append(summary);
        }
        const footer = document.createElement('div');
        footer.className = 'news-card-footer';
        const publisher = document.createElement('span');
        publisher.className = 'news-source';
        publisher.textContent = item.publisher;
        const sourceLink = document.createElement('a');
        sourceLink.className = 'news-original-link';
        sourceLink.href = isSafeNewsUrl(item.sourceUrl);
        sourceLink.target = '_blank';
        sourceLink.rel = 'noopener noreferrer';
        sourceLink.textContent = 'Original story ↗';
        footer.append(publisher, sourceLink);
        article.append(footer);
        track.append(article);
    });
    if (status) status.textContent = `${visibleItems.length} recent ${visibleItems.length === 1 ? 'story' : 'stories'}`;
}

// =========================================================
// 8. GLOBAL SERVER-CONNECTED FEEDBACK SYSTEM
// =========================================================
function initFeedbackSystem() {
    renderFeedbacks();
    const stars = document.querySelectorAll('.star-rating .star');
    const ratingInput = document.getElementById('fbRating');
    
    stars.forEach(star => {
        star.addEventListener('click', function() {
            const val = this.getAttribute('data-val');
            if(ratingInput) ratingInput.value = val;
            stars.forEach(s => {
                s.classList.remove('active');
                if (s.getAttribute('data-val') <= val) s.classList.add('active');
            });
        });
    });
}

window.handleFeedbackSubmit = async function(event) {
    event.preventDefault();
    const name = document.getElementById('fbName').value.trim();
    const email = document.getElementById('fbEmail').value.trim();
    const rating = document.getElementById('fbRating').value;
    const text = document.getElementById('fbText').value.trim();
    const statusEl = document.getElementById('fbStatus');

    if (rating === "0") { statusEl.style.color = "var(--accent-red)"; statusEl.innerText = "Please provide a star rating."; return; }
    if (!validateEmailAlgorithm(email)) { statusEl.style.color = "var(--accent-red)"; statusEl.innerText = "Please enter a valid email address format."; return; }

    statusEl.style.color = "var(--text-muted)";
    statusEl.innerText = "Submitting feedback...";
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, rating, text })
        });

        if (!response.ok) throw new Error(`Feedback request failed (${response.status})`);
        const data = await response.json();
        if(data.success) {
            renderFeedbacksFromServer(data.feedbacks);
            document.getElementById('feedbackForm').reset();
            document.getElementById('fbRating').value = "0";
            document.querySelectorAll('.star-rating .star').forEach(s => s.classList.remove('active'));
            
            statusEl.style.color = "var(--primary-blue)";
            statusEl.innerText = "Feedback posted successfully!";
            setTimeout(() => statusEl.innerText = "", 3000);
        } else {
            throw new Error();
        }
    } catch (error) {
        statusEl.style.color = "var(--accent-red)";
        statusEl.innerText = "Failed to connect to server.";
    }
}

function validateEmailAlgorithm(email) {
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) return false;
    return !['test.com', 'example.com', 'fake.com', 'email.com', 'mailinator.com', '10minutemail.com', 'tempmail.com', 'yopmail.com'].includes(email.split('@')[1].toLowerCase());
}

async function renderFeedbacks() {
    const feedContainer = document.getElementById('feedbackFeedContainer');
    if (!feedContainer) return;

    try {
        const response = await fetch(`${API_BASE_URL}/api/feedbacks`);
        if (!response.ok) throw new Error(`Feedback request failed (${response.status})`);
        const feedbacks = await response.json();
        renderFeedbacksFromServer(Array.isArray(feedbacks) ? feedbacks : []);
    } catch (error) {
        console.error("Failed to load feedbacks from server");
    }
}

function renderFeedbacksFromServer(feedbacks) {
    const feedContainer = document.getElementById('feedbackFeedContainer');
    if (!feedContainer) return;

    feedContainer.innerHTML = '';
    (Array.isArray(feedbacks) ? feedbacks : []).forEach(fb => {
        const card = document.createElement('div');
        card.className = 'fb-card';
        const header = document.createElement('div');
        header.className = 'fb-card-header';
        const author = document.createElement('span'); author.className = 'fb-author'; author.textContent = fb.name || 'Visitor';
        const date = document.createElement('span'); date.className = 'fb-date'; date.textContent = fb.date || '';
        header.append(author, date);
        const rating = Math.min(5, Math.max(0, Number.parseInt(fb.rating, 10) || 0));
        const stars = document.createElement('div'); stars.className = 'fb-stars'; stars.textContent = '★'.repeat(rating) + '☆'.repeat(5 - rating);
        const text = document.createElement('p'); text.className = 'fb-text'; text.textContent = `“${fb.text || ''}”`;
        card.append(header, stars, text);
        feedContainer.appendChild(card);
    });
}

// =========================================================
// 9. DYNAMIC AI QUIZ ENGINE
// =========================================================
window.startQuiz = async function(topicCode) {
    const topicView = document.getElementById('topic-selection-view');
    const quizView = document.getElementById('active-quiz-view');
    const resultsView = document.getElementById('results-view');
    const questionsContainer = document.getElementById('questions-container');
    const quizTitle = document.getElementById('quiz-title');
    const submitBtn = document.querySelector('.submit-quiz-btn');

    const titles = { cyber: "Cyber Security", child: "Child Safety", personal: "Personal Safety", women: "Women Safety", digital: "Digital Safety", financial: "Financial Safety" };
    const fullTopicName = titles[topicCode];
    if(quizTitle) quizTitle.innerText = fullTopicName + " Quiz";

    if(topicView) topicView.style.display = 'none';
    if(resultsView) resultsView.style.display = 'none';
    if(quizView) quizView.style.display = 'block';
    
    if(questionsContainer) {
        questionsContainer.innerHTML = `
            <div style="text-align:center; padding: 4rem 1rem;">
                <div style="font-size: 3rem; animation: pulse 1.5s infinite;">🤖</div>
                <h3 style="margin-top: 1rem; color: var(--primary-blue);">Generating AI Quiz</h3>
                <p style="color: var(--text-muted);">Our AI is actively writing 10 unique questions about ${fullTopicName}... please wait.</p>
            </div>
            <style>@keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.1); } 100% { transform: scale(1); } }</style>
        `;
    }
    if(submitBtn) submitBtn.style.display = 'none';

    window.scrollTo(0,0);

    try {
        const response = await fetch(`${API_BASE_URL}/api/generate-quiz`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic: fullTopicName })
        });

        const data = await response.json();
        
        if (data.error || !Array.isArray(data) || data.length !== 10 || data.some(q => !q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length < 2 || !Number.isInteger(Number(q.ans)) || Number(q.ans) < 0 || Number(q.ans) >= q.options.length)) {
            throw new Error("Invalid response format");
        }

        window.currentQuestions = data.map(question => ({ ...question, ans: Number(question.ans) }));
        window.userAnswers = new Array(data.length).fill(null);

        questionsContainer.innerHTML = '';
        window.currentQuestions.forEach((qObj, index) => {
            const block = document.createElement('div');
            block.className = 'question-block';
            let optionsHTML = '';
            qObj.options.forEach((opt, optIndex) => {
                optionsHTML += `<label class="option-label"><input type="radio" name="q${index}" value="${optIndex}" onchange="recordAnswer(${index}, ${optIndex})">${escapeHTML(opt)}</label>`;
            });
            block.innerHTML = `<h4>${index + 1}. ${escapeHTML(qObj.q)}</h4><div class="options-wrapper">${optionsHTML}</div>`;
            questionsContainer.appendChild(block);
        });

        if(submitBtn) submitBtn.style.display = 'block';

    } catch (error) {
        console.error(error);
        if(questionsContainer) {
            questionsContainer.innerHTML = `
                <div style="text-align:center; padding: 3rem; color: var(--accent-red);">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">⚠️️</div>
                    <h3>Loading Error</h3>
                    <p>Failed to generate AI quiz. Please ensure your backend server is running.</p>
                </div>
            `;
        }
    }
}

window.recordAnswer = function(qIndex, optIndex) { window.userAnswers[qIndex] = optIndex; }

window.submitQuiz = function() {
    let score = 0;
    if (window.userAnswers.includes(null)) { alert("Please answer all 10 questions before submitting!"); return; }

    window.currentQuestions.forEach((qObj, index) => { if (window.userAnswers[index] === qObj.ans) score++; });

    const scoreDisplay = document.getElementById('score-display');
    if(scoreDisplay) scoreDisplay.innerText = `${score} / 10`;
    
    let message = "";
    if (score === 10) message = "Perfect Score! You are highly secure.";
    else if (score >= 7) message = "Great job! You have solid safety awareness.";
    else if (score >= 4) message = "Good effort, but there is room to improve your safety knowledge.";
    else message = "Please review our safety guides. Stay aware, stay safe!";
    
    const scoreMessage = document.getElementById('score-message');
    if(scoreMessage) scoreMessage.innerText = message;

    const quizView = document.getElementById('active-quiz-view');
    const resultsView = document.getElementById('results-view');

    if(quizView) quizView.style.display = 'none';
    if(resultsView) resultsView.style.display = 'block';
    window.scrollTo(0,0);
}

window.showTopics = function() {
    const topicView = document.getElementById('topic-selection-view');
    const quizView = document.getElementById('active-quiz-view');
    const resultsView = document.getElementById('results-view');

    if(quizView) quizView.style.display = 'none';
    if(resultsView) resultsView.style.display = 'none';
    if(topicView) topicView.style.display = 'block';
    window.scrollTo(0,0);
}

// =========================================================
// 10. SAFEBOT AI CHAT INTERFACE
// =========================================================
function toggleSafeBot() {
    const modal = document.getElementById('safebotModal');
    if(modal) modal.classList.toggle('open');
}

function handleSafeBotEnter(event) {
    if (event.key === 'Enter') sendSafeBotMessage();
}

async function sendSafeBotMessage() {
    const inputEl = document.getElementById('safebotInput');
    const message = inputEl.value.trim();
    if (!message) return;

    addChatMessage(message, 'user');
    inputEl.value = '';

    const typingEl = document.getElementById('safebotTyping');
    if(typingEl) typingEl.style.display = 'block';
    scrollToChatBottom();

    try {
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: message })
        });
        
        if (!response.ok) throw new Error(`SafeBot request failed (${response.status})`);
        const data = await response.json();
        if(typingEl) typingEl.style.display = 'none';
        addChatMessage(typeof data.reply === 'string' ? data.reply : 'I could not read the response. Please try again.', 'bot');

    } catch (error) {
        if(typingEl) typingEl.style.display = 'none';
        addChatMessage("Loading Error: Unable to connect to the SafeBot AI server right now.", 'bot');
    }
}

function addChatMessage(text, sender) {
    const messagesContainer = document.getElementById('safebotMessages');
    if(!messagesContainer) return;
    
    const msgDiv = document.createElement('div');
    msgDiv.className = sender === 'user' ? 'user-msg' : 'bot-msg';
    msgDiv.textContent = text;
    
    const typingEl = document.getElementById('safebotTyping');
    messagesContainer.insertBefore(msgDiv, typingEl);
    scrollToChatBottom();
}

function scrollToChatBottom() {
    const messagesContainer = document.getElementById('safebotMessages');
    if(messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight;
}
