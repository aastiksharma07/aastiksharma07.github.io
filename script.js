

(function () {
    'use strict';



    const BLOCK_SIZE = 12;

    const INITIAL_PAUSE = 600;

    const STAGGER_DURATION = 1200;

    const SPEED_MIN = 6;
    const SPEED_MAX = 16;

    const BLACK_RATIO = 0.55;

    const OFFSCREEN_MARGIN = 80;



    const canvas = document.getElementById('intro-canvas');
    const ctx = canvas.getContext('2d');

    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;



    class Block {
        constructor(gx, gy, cx, cy) {
            this.x = gx * BLOCK_SIZE;
            this.y = gy * BLOCK_SIZE;

            this.w = BLOCK_SIZE;
            this.h = BLOCK_SIZE;

            this.color = Math.random() < BLACK_RATIO ? '#000000' : '#ffffff';

            this.active = false;
            this.gone = false;

            const dx = (this.x + this.w / 2) - cx;
            const dy = (this.y + this.h / 2) - cy;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;

            this.vx = (dx / dist) + (Math.random() - 0.5) * 0.6;
            this.vy = (dy / dist) + (Math.random() - 0.5) * 0.6;

            this.speed = SPEED_MIN + Math.random() * (SPEED_MAX - SPEED_MIN);

            this.distFromCenter = dist;
        }

        update() {
            if (!this.active || this.gone) return;

            this.x += this.vx * this.speed;
            this.y += this.vy * this.speed;

            if (
                this.x < -OFFSCREEN_MARGIN ||
                this.x > W + OFFSCREEN_MARGIN ||
                this.y < -OFFSCREEN_MARGIN ||
                this.y > H + OFFSCREEN_MARGIN
            ) {
                this.gone = true;
            }
        }

        draw() {
            if (this.gone) return;
            ctx.fillStyle = this.color;
            ctx.fillRect(
                Math.round(this.x),
                Math.round(this.y),
                this.w,
                this.h
            );
        }
    }



    const cols = Math.ceil(W / BLOCK_SIZE);
    const rows = Math.ceil(H / BLOCK_SIZE);
    const blocks = [];

    let epicenterX = W / 2;
    let epicenterY = H / 2;
    
    const avatarEl = document.getElementById('avatar-img');
    if (avatarEl) {
        const rect = avatarEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            epicenterX = rect.left + rect.width / 2;
            epicenterY = rect.top + rect.height / 2;
        } else {
            if (W > 900) {
                epicenterX = W * 0.225;
                epicenterY = H / 2;
            } else {
                epicenterX = W / 2;
                epicenterY = H * 0.19;
            }
        }
    }

    for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
            blocks.push(new Block(gx, gy, epicenterX, epicenterY));
        }
    }

    const maxDist = Math.max(...blocks.map(b => b.distFromCenter));



    let startTime = null;
    let allGone = false;

    function loop(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;

        ctx.clearRect(0, 0, W, H);

        if (elapsed > INITIAL_PAUSE) {
            const flyElapsed = elapsed - INITIAL_PAUSE;

            for (const b of blocks) {
                if (!b.active && !b.gone) {
                    const t = (b.distFromCenter / maxDist) * STAGGER_DURATION;
                    if (flyElapsed >= t) {
                        b.active = true;
                    }
                }
            }
        }

        let remaining = 0;
        for (const b of blocks) {
            b.update();
            b.draw();
            if (!b.gone) remaining++;
        }

        if (remaining === 0 && !allGone) {
            allGone = true;
            canvas.classList.add('done');
            return;
        }

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);

})();

document.addEventListener('DOMContentLoaded', () => {
    // Generic stacked card slider factory
    function initSlider(sliderSelector, badgeSelector, upBtnId, downBtnId) {
        const slider = document.querySelector(sliderSelector);
        const slides = document.querySelectorAll(badgeSelector);
        let currentSlide = 0;

        if (!slider || slides.length === 0) return;

        function showSlide(index) {
            const length = slides.length;
            slides.forEach((slide, i) => {
                slide.classList.remove('active', 'stack-1', 'stack-2');
                if (i === index) {
                    slide.classList.add('active');
                } else if (i === (index + 1) % length) {
                    slide.classList.add('stack-1');
                } else if (i === (index + 2) % length) {
                    slide.classList.add('stack-2');
                }
            });
        }

        showSlide(currentSlide);

        slides.forEach((slide, i) => {
            slide.addEventListener('click', () => {
                if (didDrag) { didDrag = false; return; }
                if (slide.classList.contains('active')) return;
                currentSlide = i;
                showSlide(currentSlide);
            });
        });

        let didDrag = false;
        const DRAG_THRESHOLD = 40;
        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let deltaX = 0;
        let deltaY = 0;

        function onStart(x, y) {
            isDragging = true;
            startX = x;
            startY = y;
            deltaX = 0;
            deltaY = 0;
            slider.classList.add('dragging');
        }

        function onMove(x, y) {
            if (!isDragging) return;
            deltaX = x - startX;
            deltaY = y - startY;
        }

        function onEnd() {
            if (!isDragging) return;
            isDragging = false;
            slider.classList.remove('dragging');

            const absDX = Math.abs(deltaX);
            const absDY = Math.abs(deltaY);
            const dominant = Math.max(absDX, absDY);

            if (dominant >= DRAG_THRESHOLD) {
                if (absDX >= absDY) {
                    if (deltaX < 0) {
                        currentSlide = (currentSlide + 1) % slides.length;
                    } else {
                        currentSlide = (currentSlide - 1 + slides.length) % slides.length;
                    }
                } else {
                    if (deltaY < 0) {
                        currentSlide = (currentSlide + 1) % slides.length;
                    } else {
                        currentSlide = (currentSlide - 1 + slides.length) % slides.length;
                    }
                }
                showSlide(currentSlide);
                didDrag = true;
            }
            deltaX = 0;
            deltaY = 0;
        }

        slider.addEventListener('mousedown', (e) => {
            e.preventDefault();
            onStart(e.clientX, e.clientY);
        });
        window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
        window.addEventListener('mouseup', () => onEnd());

        slider.addEventListener('touchstart', (e) => {
            onStart(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        slider.addEventListener('touchmove', (e) => {
            onMove(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        slider.addEventListener('touchend', () => onEnd());

        // Arrow button navigation
        const arrowUp = document.getElementById(upBtnId);
        const arrowDown = document.getElementById(downBtnId);

        if (arrowUp) {
            arrowUp.addEventListener('click', () => {
                currentSlide = (currentSlide - 1 + slides.length) % slides.length;
                showSlide(currentSlide);
            });
        }

        if (arrowDown) {
            arrowDown.addEventListener('click', () => {
                currentSlide = (currentSlide + 1) % slides.length;
                showSlide(currentSlide);
            });
        }
    }

    // Initialize all three sliders
    initSlider('.edu-slider', '.edu-badge', 'edu-arrow-up', 'edu-arrow-down');
    initSlider('.exp-slider', '.exp-badge', 'exp-arrow-up', 'exp-arrow-down');
    initSlider('.proj-slider', '.proj-badge', 'proj-arrow-up', 'proj-arrow-down');

    // ── "All" button: expand a section in-place, hide the other two ──
    const sectionMap = {
        education: {
            el: document.querySelector('.education-section'),
            badge: '.edu-badge',
            heading: 'Education',
        },
        experience: {
            el: document.querySelector('.experience-section'),
            badge: '.exp-badge',
            heading: 'Experience',
        },
        projects: {
            el: document.querySelector('.projects-section'),
            badge: '.proj-badge',
            heading: 'Projects',
        },
    };

    let expandedView = null;

    document.querySelectorAll('.all-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            expandSection(btn.dataset.section);
        });
    });

    function expandSection(key) {
        const active = sectionMap[key];
        if (!active || expandedView) return;

        // Pop-out all three sections
        Object.values(sectionMap).forEach(v => {
            v.el.classList.add('section-pop-out');
        });

        // After pop-out animation, hide and show expanded
        setTimeout(() => {
            Object.values(sectionMap).forEach(v => {
                v.el.classList.add('section-hidden');
            });
            buildExpandedView(key, active);
        }, 300);
    }

    function buildExpandedView(key, config) {
        const container = document.createElement('div');
        container.className = 'expanded-list';
        container.id = 'expanded-list-view';

        // Inline header: ← Back | HEADING
        const headerRow = document.createElement('div');
        headerRow.className = 'expanded-list-header';

        const backBtn = document.createElement('button');
        backBtn.className = 'back-btn';
        backBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>Back`;
        backBtn.addEventListener('click', () => collapseBack());

        const heading = document.createElement('h2');
        heading.className = 'section-heading';
        heading.textContent = config.heading;

        headerRow.appendChild(backBtn);
        headerRow.appendChild(heading);
        container.appendChild(headerRow);

        // Clone cards
        const origBadges = Array.from(document.querySelectorAll(config.badge));
        const cards = origBadges.map(badge => {
            const clone = badge.cloneNode(true);
            clone.classList.remove('active', 'stack-1', 'stack-2');
            clone.classList.add('expanded-card');
            return clone;
        });

        const totalCards = cards.length;
        const CARDS_PER_PAGE = 3;

        if (totalCards <= CARDS_PER_PAGE) {
            // ── Column mode: show all cards vertically ──
            const column = document.createElement('div');
            column.className = 'expanded-column';
            cards.forEach(c => column.appendChild(c));
            container.appendChild(column);
        } else {
            // ── Paginated mode: pages of CARDS_PER_PAGE with < > ──
            const totalPages = Math.ceil(totalCards / CARDS_PER_PAGE);

            const viewport = document.createElement('div');
            viewport.className = 'expanded-cards-viewport';

            const track = document.createElement('div');
            track.className = 'expanded-cards-track';

            // Build pages
            for (let p = 0; p < totalPages; p++) {
                const page = document.createElement('div');
                page.className = 'expanded-page';
                const start = p * CARDS_PER_PAGE;
                const end = Math.min(start + CARDS_PER_PAGE, totalCards);
                for (let i = start; i < end; i++) {
                    page.appendChild(cards[i]);
                }
                track.appendChild(page);
            }

            viewport.appendChild(track);
            container.appendChild(viewport);

            let currentPage = 0;

            const nav = document.createElement('div');
            nav.className = 'expanded-nav';

            const prevBtn = document.createElement('button');
            prevBtn.className = 'expanded-nav-btn prev-btn';
            prevBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>`;

            const indicator = document.createElement('span');
            indicator.className = 'expanded-page-indicator';

            const nextBtn = document.createElement('button');
            nextBtn.className = 'expanded-nav-btn next-btn';
            nextBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"></polyline></svg>`;

            function updateNav() {
                track.style.transform = `translateX(-${currentPage * 100}%)`;
                indicator.textContent = `${currentPage + 1} / ${totalPages}`;
                prevBtn.disabled = currentPage === 0;
                nextBtn.disabled = currentPage === totalPages - 1;
            }

            prevBtn.addEventListener('click', () => {
                if (currentPage > 0) { currentPage--; updateNav(); }
            });
            nextBtn.addEventListener('click', () => {
                if (currentPage < totalPages - 1) { currentPage++; updateNav(); }
            });

            nav.appendChild(prevBtn);
            nav.appendChild(indicator);
            nav.appendChild(nextBtn);
            container.appendChild(nav);
            updateNav();
        }

        // Insert in-place (before the education section)
        const firstSection = sectionMap.education.el;
        firstSection.parentNode.insertBefore(container, firstSection);
        expandedView = container;
    }

    function collapseBack() {
        if (!expandedView) return;

        // Pop-out the expanded view
        expandedView.classList.add('collapsing');

        setTimeout(() => {
            expandedView.remove();
            expandedView = null;

            // Restore and pop-in all sections
            Object.values(sectionMap).forEach(v => {
                v.el.classList.remove('section-hidden', 'section-pop-out');
                v.el.classList.add('section-restoring');
            });

            // Clean up restoring class after animation
            setTimeout(() => {
                Object.values(sectionMap).forEach(v => {
                    v.el.classList.remove('section-restoring');
                });
            }, 350);
        }, 300);
    }
});

// CV Download
document.addEventListener('DOMContentLoaded', () => {
    const cvBtn = document.getElementById('download-cv-btn');
    if (!cvBtn) return;

    cvBtn.addEventListener('click', (e) => {
        e.preventDefault();
        generateCV();
    });

    function generateCV() {
        const cvHTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Aastik Sharma - CV</title>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
        font-family: 'Georgia', 'Times New Roman', serif;
        color: #1a1a1a;
        max-width: 800px;
        margin: 0 auto;
        padding: 40px 50px;
        line-height: 1.6;
    }
    h1 {
        font-size: 28px;
        letter-spacing: -0.02em;
        margin-bottom: 6px;
    }
    .contact {
        font-size: 13px;
        color: #555;
        margin-bottom: 24px;
        padding-bottom: 16px;
        border-bottom: 1.5px solid #1a1a1a;
    }
    .contact a { color: #555; text-decoration: none; }
    .contact span { margin: 0 8px; color: #ccc; }
    h2 {
        font-size: 14px;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #1a1a1a;
        margin-top: 24px;
        margin-bottom: 12px;
        padding-bottom: 4px;
        border-bottom: 1px solid #ddd;
    }
    .item {
        margin-bottom: 14px;
    }
    .item strong {
        font-size: 15px;
        display: block;
    }
    .item .sub {
        font-size: 14px;
        color: #444;
    }
    .item .location {
        font-size: 13px;
        color: #666;
    }
    .item .date {
        font-size: 12px;
        color: #888;
    }
    .item .badge {
        display: inline-block;
        font-size: 11px;
        color: #666;
        border: 1px solid #ccc;
        padding: 1px 6px;
        border-radius: 3px;
        margin-left: 6px;
        vertical-align: middle;
    }
    .item a {
        font-size: 13px;
        color: #333;
    }
    @media print {
        body { padding: 20px 30px; }
    }
</style>
</head>
<body>
    <h1>Aastik Sharma</h1>
    <div class="contact">
        <a href="mailto:hello@aastikz.me">hello@aastikz.me</a>
        <span>|</span>
        <a href="https://linkedin.com/in/aastiksharma07">LinkedIn</a>
        <span>|</span>
        <a href="https://github.com/aastiksharma07">GitHub</a>
        <span>|</span>
        <a href="https://x.com/aastiksharma07">X (Twitter)</a>
    </div>

    <h2>Experience</h2>
    <div class="item">
        <strong>Trackier</strong>
        <span class="sub">Intern</span>
        <span class="location">Noida, India · Remote</span>
        <span class="date">Oct 2025 - Present</span>
    </div>
    <div class="item">
        <strong>EmergentX Labs</strong>
        <span class="sub">Intern</span>
        <span class="location">Hong Kong · Remote</span>
        <span class="date">Feb 2025 - May 2025</span>
    </div>

    <h2>Education</h2>
    <div class="item">
        <strong>BITS Pilani</strong>
        <span class="sub">BSc Computer Science</span>
        <span class="date">September 2025 - 2028</span>
    </div>
    <div class="item">
        <strong>University of Rajasthan</strong>
        <span class="sub">Bachelor of Computer Application (BCA)</span>
        <span class="date">August 2024 - May 2027</span>
    </div>
    <div class="item">
        <strong>ISC (12th) — CISCE Board</strong>
        <span class="date">May 2024</span>
    </div>

    <h2>Projects</h2>
    <div class="item">
        <strong>TripSplit <span class="badge">Web App</span></strong>
        <span class="sub">Collaborative group expense tracker with smart debt minimization and real-time balance calculations.</span>
        <a href="https://tripsplit.aastikz.me">tripsplit.aastikz.me</a>
    </div>
    <div class="item">
        <strong>Neo Page <span class="badge">Browser Extension</span></strong>
        <span class="sub">A minimal, distraction-free new tab page browser extension.</span>
        <a href="https://neopage.aastikz.me">neopage.aastikz.me</a>
    </div>
    <div class="item">
        <strong>Techish Blog <span class="badge">Web</span></strong>
        <span class="sub">A tech news blog page.</span>
        <a href="https://techish.aastikz.me">techish.aastikz.me</a>
    </div>
    <div class="item">
        <strong>Saheli Fashion <span class="badge">E-Store</span></strong>
        <span class="sub">An online e-store for a small-batch Indian ethnic wear fashion brand.</span>
        <a href="https://saheliii.com">saheliii.com</a>
    </div>
    <div class="item">
        <strong>HerVent <span class="badge">Platform</span></strong>
        <span class="sub">An anonymous peer support platform for girls — vent freely, be heard, no judgement.</span>
        <a href="https://hervent.in">hervent.in</a>
    </div>
</body>
</html>`;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(cvHTML);
            printWindow.document.close();
            // Give the page time to render before triggering print
            printWindow.onload = () => {
                setTimeout(() => {
                    printWindow.print();
                }, 300);
            };
        }
    }
});

// Disable right-click, copy, cut, paste, and drag
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('copy', (e) => e.preventDefault());
document.addEventListener('cut', (e) => e.preventDefault());
document.addEventListener('paste', (e) => e.preventDefault());
document.addEventListener('dragstart', (e) => e.preventDefault());
