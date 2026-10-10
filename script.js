function playIntro() {
    'use strict';

    const BLOCK_SIZE = 12;

    const INITIAL_PAUSE = 600;

    const STAGGER_DURATION = 1200;

    const SPEED_MIN = 6;
    const SPEED_MAX = 16;

    const BLACK_RATIO = 0.55;

    const OFFSCREEN_MARGIN = 80;

    const canvas = document.getElementById('intro-canvas');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ctx = canvas.getContext('2d');
    if (reducedMotion.matches || !ctx) {
        canvas.classList.add('done');
        return;
    }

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

        update(step) {
            if (!this.active || this.gone) return;

            this.x += this.vx * this.speed * step;
            this.y += this.vy * this.speed * step;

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

    const maxDist = blocks.reduce((max, block) => Math.max(max, block.distFromCenter), 0);

    let startTime = null;
    let allGone = false;
    let previousTime = null;

    function loop(timestamp) {
        if (startTime === null) startTime = timestamp;
        // Preserve the original speed on displays with different refresh rates.
        const step = previousTime === null ? 1 : Math.min(2, (timestamp - previousTime) / (1000 / 60));
        previousTime = timestamp;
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
            b.update(step);
            b.draw();
            if (!b.gone) remaining++;
        }

        if ((remaining === 0 || elapsed > 8000 || reducedMotion.matches) && !allGone) {
            allGone = true;
            canvas.classList.add('done');
            return;
        }

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);

}

document.addEventListener('DOMContentLoaded', () => {
    if (document.documentElement.classList.contains('resume-view')) {
        document.title = 'Aastik Sharma – Résumé';
        document.querySelector('meta[name="description"]').content = 'Aastik Sharma’s résumé: experience, education, web development projects and technical skills.';
        renderResume();
        return;
    }
    const sliderControllers = new Map();

    function initSlider(sliderSelector, badgeSelector, upBtnId, downBtnId) {
        const slider = document.querySelector(sliderSelector);
        const slides = Array.from(document.querySelectorAll(badgeSelector));
        if (!slider || !slides.length) return;
        const section = slider.closest('.education-section, .experience-section, .projects-section');
        if (slider.matches('.proj-slider')) {
            slider.querySelectorAll('.project-preview img').forEach(image => { image.loading = 'eager'; });
        }
        let currentSlide = Math.max(0, slides.findIndex(slide => slide.classList.contains('active')));
        let pointer = null;
        let didDrag = false;
        let moving = false;
        let queuedSlide = null;

        function syncAccessibility() {
            slider.setAttribute('aria-label', `${section.querySelector('.section-heading').textContent} cards, ${currentSlide + 1} of ${slides.length}`);
            slides.forEach((slide, index) => {
                slide.inert = index !== currentSlide;
                slide.setAttribute('aria-hidden', String(index !== currentSlide));
            });
        }

        async function showSlide(index, withMotion = true) {
            index = (index + slides.length) % slides.length;
            if (moving) { queuedSlide = index; return; }
            if (withMotion && index === currentSlide) return;
            const visible = slides.filter(slide => slide.matches('.active, .stack-1, .stack-2'));
            const neighbors = [...section.parentNode.children].filter(el => el !== section);
            // A previous project can be hidden deeper in the deck. Keep its own
            // position so it rises from behind instead of appearing at the front.
            const before = withMotion ? capture([...new Set([...visible, slides[index], ...neighbors])]) : new Map();
            const origin = before.get(slides[currentSlide]);
            currentSlide = index;
            slides.forEach((slide, i) => {
                slide.classList.toggle('active', i === index);
                slide.classList.toggle('stack-1', i === (index + 1) % slides.length && i !== index);
                slide.classList.toggle('stack-2', i === (index + 2) % slides.length && i !== index && slides.length > 2);
            });
            syncAccessibility();
            if (!withMotion) return;
            // Keep the profile fixed while card heights and neighboring stacks adapt.
            const templateSlides = overviewTemplate.querySelectorAll(badgeSelector);
            slides.forEach((slide, i) => { templateSlides[i].className = slide.className; });
            fitCards();
            moving = true;
            const motions = [];
            before.forEach((rect, slide) => {
                if (!slides.includes(slide)) motions.push(moveFrom(slide, rect));
                else if (!slide.matches('.active, .stack-1, .stack-2')) motions.push(retreatIntoDeck(slide, rect));
            });
            slides.filter(slide => slide.matches('.active, .stack-1, .stack-2'))
                .forEach(slide => motions.push(moveFrom(slide, before.get(slide) || origin)));
            await Promise.all(motions);
            moving = false;
            if (queuedSlide !== null) {
                const next = queuedSlide;
                queuedSlide = null;
                showSlide(next);
            }
        }

        showSlide(currentSlide, false);
        sliderControllers.set(slider, {
            syncAccessibility,
            prepareExpand() {
                queuedSlide = null;
                slides.forEach(slide => {
                    slide.getAnimations().forEach(animation => animation.cancel());
                    if (slide.classList.contains('deck-leaving')) {
                        slide.classList.remove('deck-leaving');
                        slide.style.opacity = '';
                        slide.style.zIndex = '';
                        slide.style.transform = '';
                    }
                });
            },
        });
        document.getElementById(upBtnId).addEventListener('click', () => showSlide((queuedSlide ?? currentSlide) - 1));
        document.getElementById(downBtnId).addEventListener('click', () => showSlide((queuedSlide ?? currentSlide) + 1));
        slider.addEventListener('keydown', event => {
            if (slider.matches('.proj-slider') && event.target === slider
                && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                if (matchMedia('(max-width: 900px)').matches) openProjectPreview(slides[currentSlide], slider);
                else expandSection('projects');
                return;
            }
            const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 };
            if (event.key in offsets || event.key === 'Home' || event.key === 'End') {
                event.preventDefault();
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1
                    : (queuedSlide ?? currentSlide) + offsets[event.key];
                showSlide(next);
            }
        });
        slider.addEventListener('pointerdown', event => {
            if (!event.isPrimary || event.button !== 0) return;
            didDrag = false;
            pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
            slider.classList.add('dragging');
        });
        slider.addEventListener('pointermove', event => {
            if (!pointer || pointer.id !== event.pointerId) return;
            if (Math.max(Math.abs(event.clientX - pointer.x), Math.abs(event.clientY - pointer.y)) > 8) {
                didDrag = true;
                slider.setPointerCapture(event.pointerId);
            }
        });
        slider.addEventListener('dragstart', event => event.preventDefault());
        slider.addEventListener('pointerup', event => {
            if (!pointer || pointer.id !== event.pointerId) return;
            const dx = event.clientX - pointer.x;
            const dy = event.clientY - pointer.y;
            const distance = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
            // Small drags should never be mistaken for taps that expand a project.
            didDrag ||= Math.max(Math.abs(dx), Math.abs(dy)) > 8;
            if (Math.abs(distance) >= 40) {
                showSlide((queuedSlide ?? currentSlide) + (distance < 0 ? 1 : -1));
            }
            pointer = null;
            slider.classList.remove('dragging');
        });
        slider.addEventListener('pointercancel', () => {
            didDrag = true;
            pointer = null;
            slider.classList.remove('dragging');
        });
        slider.addEventListener('click', event => {
            if (didDrag) {
                event.preventDefault();
                event.stopImmediatePropagation();
                didDrag = false;
                return;
            }
            if (slider.matches('.proj-slider') && !event.target.closest('a, button')) {
                if (matchMedia('(max-width: 900px)').matches) openProjectPreview(slides[currentSlide], slider);
                else expandSection('projects');
            }
        });
    }

    // Initialize all three sliders
    initSlider('.edu-slider', '.edu-badge', 'edu-arrow-up', 'edu-arrow-down');
    initSlider('.exp-slider', '.exp-badge', 'exp-arrow-up', 'exp-arrow-down');
    initSlider('.proj-slider', '.proj-badge', 'proj-arrow-up', 'proj-arrow-down');

    // Keep the original cards so expanding can animate from their actual stack.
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

    const info = document.querySelector('.col-info');
    const stage = info.querySelector('.cards-stage');
    const overview = stage.querySelector('.collapsed-view');
    const overviewTemplate = overview.cloneNode(true);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const MOVE_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';
    let expandedView = null;
    let changingLayout = false;
    let resizeFrame = null;

    // The profile stays outside this fixed card area during every transition.
    function fitOverview() {
        info.style.paddingTop = '';
        const mobileColumn = matchMedia('(max-width: 900px)').matches
            && !matchMedia('(min-width: 600px) and (max-height: 520px)').matches;
        document.documentElement.style.setProperty('--portrait-height', '0px');
        fitProjectDeck();
        const measure = overviewTemplate.cloneNode(true);
        measure.className = 'overview-measure';
        measure.inert = true;
        measure.setAttribute('aria-hidden', 'true');
        measure.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        stage.appendChild(measure);
        const naturalHeight = measure.offsetHeight;
        measure.remove();
        if (mobileColumn) {
            // Give the full portrait priority, then fit the cards into the remaining space.
            const portraitHeight = Math.min(320, Math.max(140, innerHeight * .28));
            document.documentElement.style.setProperty('--portrait-height', `${portraitHeight}px`);
        } else if (!mobileColumn) {
            const padding = parseFloat(getComputedStyle(info).paddingTop);
            const spare = Math.max(0, stage.clientHeight - naturalHeight);
            info.style.paddingTop = `${padding + spare * .5}px`;
        }
        fitCards(naturalHeight);
    }

    function fitProjectDeck() {
        const measure = document.createElement('div');
        measure.className = 'overview-measure';
        measure.inert = true;
        measure.setAttribute('aria-hidden', 'true');
        measure.style.setProperty('--project-card-height', '0px');
        const section = overviewTemplate.querySelector('.projects-section').cloneNode(true);
        section.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        section.querySelectorAll('.proj-badge').forEach(card => { card.className = 'proj-badge active'; });
        measure.appendChild(section);
        stage.appendChild(measure);
        const height = Math.max(...[...section.querySelectorAll('.proj-badge')].map(card => card.offsetHeight));
        measure.remove();
        stage.style.setProperty('--project-card-height', `${height}px`);
    }

    function fitCards(naturalHeight = overview.offsetHeight) {
        const scale = Math.min(1, Math.max(.1, (stage.clientHeight - 2) / naturalHeight));
        overview.style.setProperty('--overview-scale', scale);
    }

    function capture(elements) {
        return new Map(elements.filter(el => !el.hidden).map(el => {
            const rect = el.getBoundingClientRect();
            rect.baseWidth = el.offsetWidth;
            rect.baseHeight = el.offsetHeight;
            return [el, rect];
        }));
    }

    function animate(el, keyframes, duration = 400, delay = 0) {
        if (reducedMotion.matches) return Promise.resolve();
        const animation = el.animate(keyframes, { duration, delay, easing: MOVE_EASING, fill: 'both' });
        return animation.finished.catch(() => {}).then(() => animation.cancel());
    }

    function moveFrom(el, from, delay = 0) {
        if (!from || el.hidden || getComputedStyle(el).opacity === '0') return Promise.resolve();
        const finalTransform = getComputedStyle(el).transform;
        const inlineTransform = el.style.transform;
        el.style.transform = 'none';
        const target = el.getBoundingClientRect();
        el.style.transform = inlineTransform;
        if (!target.width || !target.height) return Promise.resolve();
        const parentScale = target.width / el.offsetWidth;
        const x = (from.left + from.width / 2 - target.left - target.width / 2) / parentScale;
        const y = (from.top + from.height / 2 - target.top - target.height / 2) / parentScale;
        return animate(el, [
            { transform: `translate(${x}px, ${y}px) scale(${from.width / target.width}, ${from.height / target.height})` },
            { transform: finalTransform },
        ], 400, delay);
    }

    function popIn(el, delay = 0, direction = 0) {
        const finalTransform = getComputedStyle(el).transform;
        return animate(el, [
            { transform: `translate(${direction * 28}px, 12px) scale(0)` },
            { transform: finalTransform },
        ], 300, delay);
    }

    function retreatIntoDeck(card, from) {
        // Extra project cards tuck behind the deck instead of shrinking above its front.
        card.classList.add('deck-leaving');
        card.style.opacity = '.35';
        card.style.zIndex = '0';
        card.style.transform = 'translateY(16px) scale(.952)';
        return moveFrom(card, from).then(() => {
            if (!card.classList.contains('deck-leaving')) return;
            card.classList.remove('deck-leaving');
            card.style.opacity = '';
            card.style.zIndex = '';
            card.style.transform = '';
        });
    }

    function expandProjectMedia(source, from, card) {
        const target = card.querySelector('.project-preview img, .archived-preview');
        if (!target || card.hidden || reducedMotion.matches || !from?.width) return Promise.resolve();
        const to = target.getBoundingClientRect();
        if (!to.width || !to.height) return Promise.resolve();
        const overlay = document.createElement('div');
        overlay.className = 'project-media-morph';
        overlay.setAttribute('aria-hidden', 'true');
        Object.assign(overlay.style, {
            position: 'fixed', left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`,
            zIndex: '40', pointerEvents: 'none', overflow: 'hidden', transformOrigin: 'top left',
            borderRadius: '6px', background: '#fff', border: '1px solid var(--line)',
        });
        const logo = source.cloneNode(true);
        const preview = target.cloneNode(true);
        [logo, preview].forEach((media, index) => {
            media.removeAttribute('id');
            media.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
            media.hidden = false;
            Object.assign(media.style, {
                position: 'absolute', inset: '0', width: '100%', height: '100%', maxWidth: 'none', margin: '0',
                border: '0', borderRadius: '0', transform: 'none', visibility: 'visible',
                objectFit: index === 0 ? 'contain' : 'cover', display: media.tagName === 'IMG' ? 'block' : 'flex',
            });
            if (media.tagName === 'IMG') media.loading = 'eager';
        });
        overlay.append(logo, preview);
        document.body.appendChild(overlay);
        const priorVisibility = target.style.visibility;
        target.style.visibility = 'hidden';
        return Promise.all([
            animate(overlay, [
                { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
                { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` },
            ], 480),
            animate(logo, [{ opacity: 1 }, { opacity: 0 }], 240, 100),
            animate(preview, [{ opacity: 0 }, { opacity: 1 }], 240, 100),
        ]).then(() => {
            target.style.visibility = priorVisibility;
            overlay.remove();
        });
    }

    function popOut(el, direction = 0, from = null) {
        if ((el.hidden && !from) || reducedMotion.matches) return Promise.resolve();
        const rect = from || el.getBoundingClientRect();
        const baseWidth = rect.baseWidth || el.offsetWidth || rect.width;
        const baseHeight = rect.baseHeight || el.offsetHeight || rect.height;
        const ghost = document.createElement('div');
        ghost.className = 'motion-ghost';
        if (el.closest('.collapsed-view')) ghost.classList.add('from-overview');
        ghost.style.setProperty('--project-card-height', getComputedStyle(el).getPropertyValue('--project-card-height'));
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        const content = el.cloneNode(true);
        content.hidden = false;
        content.removeAttribute('id');
        content.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'));
        Object.assign(content.style, {
            margin: '0', maxWidth: 'none', width: `${baseWidth}px`, height: `${baseHeight}px`,
            transformOrigin: 'top left', transform: `scale(${rect.width / baseWidth}, ${rect.height / baseHeight})`,
            opacity: '1',
        });
        ghost.appendChild(content);
        Object.assign(ghost.style, {
            left: `${rect.left}px`, top: `${rect.top}px`,
            width: `${rect.width}px`, height: `${rect.height}px`,
        });
        document.body.appendChild(ghost);
        return animate(ghost, [
            { transform: 'translate(0, 0) scale(1)' },
            { transform: `translate(${direction * -28}px, 12px) scale(0)` },
        ], 320).then(() => ghost.remove());
    }

    function beginLayoutChange() {
        changingLayout = true;
        info.classList.add('layout-changing');
    }

    async function finishLayoutChange(motions) {
        await Promise.all(motions);
        info.classList.remove('layout-changing');
        changingLayout = false;
        // A resize during motion still needs to update the settled layout.
        if (resizeFrame !== null) {
            cancelAnimationFrame(resizeFrame);
            resizeFrame = null;
            fitOverview();
            refreshExpandedLayout();
        }
    }

    function outerHeight(el) {
        const style = getComputedStyle(el);
        return el.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
    }

    function availableCardHeight(view, paginated) {
        const gap = parseFloat(getComputedStyle(view.container).gap);
        return Math.max(1, stage.clientHeight - outerHeight(view.header) - gap - 2
            - (paginated ? outerHeight(view.nav) + gap : 0));
    }

    function layoutPages(view, anchorIndex = 0) {
        view.cards.forEach(card => { card.hidden = false; });
        view.column.style.setProperty('--page-scale', 1);
        view.nav.hidden = true;
        const style = getComputedStyle(view.column);
        const gap = parseFloat(style.gap);
        const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const heights = view.cards.map(card => card.offsetHeight);
        const pageHeight = (start, size) => heights.slice(start, start + size).reduce((sum, height) => sum + height, 0)
            + gap * (Math.min(size, heights.length - start) - 1) + padding;
        let pageSize = heights.length;
        let available = availableCardHeight(view, false);
        if (pageHeight(0, pageSize) > available) {
            view.nav.hidden = false;
            available = availableCardHeight(view, true);
            pageSize = Math.min(4, heights.length);
            while (pageSize > 1 && heights.some((_, start) => start % pageSize === 0
                && pageHeight(start, pageSize) > available)) pageSize--;
        }
        view.pageSize = pageSize;
        view.totalPages = Math.ceil(heights.length / pageSize);
        view.page = Math.min(Math.floor(anchorIndex / pageSize), view.totalPages - 1);
        view.nav.hidden = view.totalPages === 1;
        const tallest = Math.max(...heights.filter((_, i) => i % pageSize === 0)
            .map((_, page) => pageHeight(page * pageSize, pageSize)));
        const scale = Math.min(1, available / tallest);
        view.column.style.setProperty('--page-scale', scale);
        view.area.style.height = `${Math.min(tallest, available)}px`;
        showPage(view);
    }

    function showPage(view) {
        const start = view.page * view.pageSize;
        view.cards.forEach((card, i) => { card.hidden = i < start || i >= start + view.pageSize; });
        const label = view.indicator.querySelector('.sr-only') || document.createElement('span');
        label.className = 'sr-only';
        label.setAttribute('aria-live', 'polite');
        label.textContent = `${view.page + 1} / ${view.totalPages}`;
        const dots = view.indicator.querySelector('.page-dots') || document.createElement('span');
        dots.className = 'page-dots';
        if (dots.children.length !== view.totalPages) dots.replaceChildren();
        for (let page = 0; page < view.totalPages; page++) {
            const existing = dots.children[page];
            const dot = existing || document.createElement('button');
            dot.type = 'button';
            dot.className = `page-dot${page === view.page ? ' current' : ''}`;
            dot.setAttribute('aria-label', `Go to ${view.config.heading.toLowerCase()} page ${page + 1}`);
            if (page === view.page) dot.setAttribute('aria-current', 'page');
            else dot.removeAttribute('aria-current');
            if (!existing) {
                dot.addEventListener('click', () => changePage(page - view.page));
                dots.appendChild(dot);
            }
        }
        dots.removeAttribute('aria-hidden');
        if (!label.parentNode) view.indicator.replaceChildren(label, dots);
        view.prev.disabled = view.page === 0;
        view.next.disabled = view.page === view.totalPages - 1;
        if (document.activeElement === view.next && view.next.disabled) view.prev.focus({ preventScroll: true });
        if (document.activeElement === view.prev && view.prev.disabled) view.next.focus({ preventScroll: true });
    }

    async function changePage(direction) {
        const view = expandedView;
        if (!view || changingLayout) return;
        const page = view.page + direction;
        if (page === view.page || page < 0 || page >= view.totalPages) return;
        const before = capture([view.header, view.nav]);
        beginLayoutChange();
        const motions = view.cards.filter(card => !card.hidden).map(card => popOut(card, direction));
        view.page = page;
        showPage(view);
        before.forEach((rect, el) => motions.push(moveFrom(el, rect)));
        view.cards.filter(card => !card.hidden).forEach((card, i) => motions.push(popIn(card, i * 40, direction)));
        await finishLayoutChange(motions);
    }

    document.querySelectorAll('.all-btn, .section-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            expandSection(btn.dataset.section);
        });
    });

    async function expandSection(key) {
        const active = sectionMap[key];
        if (!active || expandedView || changingLayout) return;
        const heading = active.el.querySelector('.section-heading');
        const originals = Array.from(active.el.querySelectorAll(active.badge));
        const frontCard = originals.find(card => card.classList.contains('active'));
        const frontMedia = key === 'projects' && matchMedia('(min-width: 901px)').matches
            ? frontCard.querySelector('.proj-logo:not([hidden]), .logo-placeholder') : null;
        const mediaBefore = frontMedia?.getBoundingClientRect();
        const before = capture([heading, ...originals]);
        sliderControllers.get(originals[0].parentNode).prepareExpand();
        active.el.querySelector('.all-btn').setAttribute('aria-expanded', 'true');
        heading.querySelector('.section-toggle').setAttribute('aria-expanded', 'true');
        beginLayoutChange();
        const motions = Object.values(sectionMap).filter(section => section !== active)
            .map(section => popOut(section.el));
        const view = buildExpandedView(key, active, originals, heading);
        Object.values(sectionMap).forEach(section => section.el.classList.add('section-hidden'));
        // Keep the collection ordered, and retain the current desktop project's page for its media transition.
        layoutPages(view, frontMedia ? originals.indexOf(frontCard) : 0);
        if (frontMedia) motions.push(expandProjectMedia(frontMedia, mediaBefore, frontCard));
        const activeRect = before.get(originals.find(card => card.classList.contains('active')));
        before.forEach((rect, el) => {
            if (!originals.includes(el)) motions.push(moveFrom(el, rect));
        });
        view.cards.filter(card => !card.hidden).forEach((card, i) => {
            // Retain the stack's depth until each back card has slid out behind the front.
            card.style.zIndex = String(card === frontCard ? view.cards.length + 3
                : card.classList.contains('stack-1') ? view.cards.length + 2
                : card.classList.contains('stack-2') ? view.cards.length + 1 : view.cards.length - i);
            motions.push(moveFrom(card, before.get(card) || activeRect, card === frontCard ? 0 : 55 + i * 55));
            const tags = card.querySelector('.project-tags');
            if (tags && getComputedStyle(tags).display !== 'none') motions.push(animate(tags, [
                { transform: 'translateY(7px)', clipPath: 'inset(0 0 100% 0)' },
                { transform: 'none', clipPath: 'inset(0 0 0 0)' },
            ], 260, 180 + i * 35));
        });
        motions.push(popIn(view.back, 100));
        if (!view.nav.hidden) motions.push(popIn(view.nav, 150));
        await finishLayoutChange(motions);
        view.cards.forEach(card => { card.style.zIndex = ''; });
        view.back.focus({ preventScroll: true });
    }

    function buildExpandedView(key, config, originals, heading) {
        const container = document.createElement('div');
        container.className = 'expanded-list';
        container.id = 'expanded-list-view';

        // Inline header: ← Back | HEADING
        const headerRow = document.createElement('div');
        headerRow.className = 'expanded-list-header';

        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'back-btn';
        backBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>Back`;
        backBtn.addEventListener('click', () => collapseBack());

        const headingHome = heading.parentNode;
        headerRow.appendChild(backBtn);
        headerRow.appendChild(heading);
        container.appendChild(headerRow);

        const slider = originals[0].parentNode;
        const activeIndex = Math.max(0, originals.findIndex(card => card.classList.contains('active')));
        const cards = key === 'projects' ? [...originals]
            : [...originals.slice(activeIndex), ...originals.slice(0, activeIndex)];
        const column = document.createElement('div');
        column.className = 'expanded-column';
        cards.forEach(card => {
            card.classList.add('expanded-card');
            card.inert = false;
            card.removeAttribute('aria-hidden');
            column.appendChild(card);
        });
        const area = document.createElement('div');
        area.className = 'expanded-cards-area';
        area.appendChild(column);
        container.appendChild(area);

        const nav = document.createElement('div');
        nav.className = 'expanded-nav';
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'expanded-nav-btn prev-btn';
        prevBtn.setAttribute('aria-label', `Previous ${config.heading.toLowerCase()} page`);
        prevBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6 6-6-6 6-6"/></svg>';
        const indicator = document.createElement('span');
        indicator.className = 'expanded-page-indicator';
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'expanded-nav-btn next-btn';
        nextBtn.setAttribute('aria-label', `Next ${config.heading.toLowerCase()} page`);
        nextBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
        prevBtn.addEventListener('click', () => changePage(-1));
        nextBtn.addEventListener('click', () => changePage(1));
        nav.append(prevBtn, indicator, nextBtn);
        container.appendChild(nav);
        container.addEventListener('keydown', event => {
            if (event.key === 'Escape') collapseBack();
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                changePage(event.key === 'ArrowLeft' ? -1 : 1);
            }
        });

        stage.appendChild(container);
        expandedView = {
            container, header: headerRow, heading, headingHome, back: backBtn,
            column, area, nav, prev: prevBtn, next: nextBtn, indicator,
            cards, originals, slider, config, key, page: 0,
        };
        return expandedView;
    }

    async function collapseBack() {
        const view = expandedView;
        if (!view || changingLayout) return;
        const before = capture([view.heading, ...view.cards]);
        beginLayoutChange();
        const motions = [popOut(view.back), popOut(view.nav)];
        view.cards.filter(card => !card.hidden && !card.matches('.active, .stack-1, .stack-2'))
            .forEach(card => motions.push(popOut(card)));
        view.headingHome.prepend(view.heading);
        view.originals.forEach(card => {
            card.classList.remove('expanded-card');
            card.hidden = false;
            view.slider.appendChild(card);
        });
        sliderControllers.get(view.slider).syncAccessibility();
        view.container.remove();
        expandedView = null;
        view.config.el.querySelector('.all-btn').setAttribute('aria-expanded', 'false');
        view.heading.querySelector('.section-toggle').setAttribute('aria-expanded', 'false');
        Object.values(sectionMap).forEach(section => section.el.classList.remove('section-hidden'));
        before.forEach((rect, el) => motions.push(moveFrom(el, rect)));
        // Cards from another page join the returning stack instead of snapping in.
        const stackOrigin = before.get(view.cards.find(card => before.has(card)));
        view.originals.filter(card => !before.has(card) && card.matches('.active, .stack-1, .stack-2'))
            .forEach(card => motions.push(moveFrom(card, stackOrigin)));
        Object.values(sectionMap).filter(section => section !== view.config)
            .forEach((section, i) => motions.push(popIn(section.el, 70 + i * 45)));
        await finishLayoutChange(motions);
        view.config.el.querySelector(matchMedia('(max-width: 900px)').matches ? '.section-toggle' : '.all-btn')
            .focus({ preventScroll: true });
    }

    async function refreshExpandedLayout() {
        const view = expandedView;
        if (!view || changingLayout) return;
        const before = capture([view.header, view.nav, ...view.cards]);
        beginLayoutChange();
        const anchor = view.page * view.pageSize;
        layoutPages(view, anchor);
        const motions = [];
        before.forEach((rect, el) => {
            motions.push(el.hidden ? popOut(el, 0, rect) : moveFrom(el, rect));
        });
        view.cards.filter(card => !card.hidden && !before.has(card))
            .forEach((card, i) => motions.push(popIn(card, i * 35)));
        if (!view.nav.hidden && !before.has(view.nav)) motions.push(popIn(view.nav));
        await finishLayoutChange(motions);
    }

    window.addEventListener('resize', () => {
        if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            if (changingLayout) return;
            resizeFrame = null;
            fitOverview();
            refreshExpandedLayout();
        });
    });

    fitOverview();
    playIntro();

    // A dispersal-style pixel centered on the native pointer's tip.
    const desktopPointer = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
    const particle = document.createElement('span');
    particle.className = 'pointer-particle';
    particle.setAttribute('aria-hidden', 'true');
    document.body.appendChild(particle);
    function hideParticle() {
        particle.hidden = true;
    }
    hideParticle();
    document.addEventListener('pointermove', event => {
        if (!desktopPointer.matches || event.pointerType !== 'mouse') {
            hideParticle();
            return;
        }
        particle.style.setProperty('--pointer-x', `${event.clientX}px`);
        particle.style.setProperty('--pointer-y', `${event.clientY}px`);
        particle.hidden = false;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', hideParticle);
    window.addEventListener('blur', hideParticle);
    desktopPointer.addEventListener('change', hideParticle);

    const dialog = document.querySelector('.preview-dialog');
    let previewTrigger = null;
    let closingPreview = false;
    function openProjectPreview(card, trigger) {
        if (dialog.open || changingLayout) return;
        const button = card.querySelector('button.project-preview');
        const image = dialog.querySelector('.preview-full-image');
        const archive = dialog.querySelector('.preview-archive');
        const liveLink = dialog.querySelector('.preview-live-link');
        previewTrigger = trigger;
        dialog.querySelector('#preview-title').textContent = card.querySelector('.proj-info strong').textContent;
        image.hidden = !button;
        archive.hidden = !!button;
        liveLink.hidden = !button;
        if (button) {
            const thumbnail = button.querySelector('img');
            image.src = thumbnail.src;
            image.alt = thumbnail.alt;
            liveLink.href = button.dataset.url;
            liveLink.firstChild.textContent = button.dataset.project === 'Neo Page' ? 'View extension ' : 'Live demo ';
            dialog.querySelector('.preview-dialog-domain').textContent = new URL(button.dataset.url).hostname;
        } else {
            archive.textContent = card.querySelector('.proj-info p').textContent;
            liveLink.removeAttribute('href');
            dialog.querySelector('.preview-dialog-domain').textContent = card.querySelector('.project-state').textContent;
        }
        dialog.showModal();
        popIn(dialog);
    }
    document.querySelectorAll('button.project-preview').forEach(button => {
        button.addEventListener('click', () => {
            openProjectPreview(button.closest('.proj-badge'), button);
        });
    });
    async function closePreview() {
        if (!dialog.open || closingPreview) return;
        closingPreview = true;
        dialog.getAnimations().forEach(animation => animation.cancel());
        await animate(dialog, [{ transform: 'scale(1)' }, { transform: 'translateY(12px) scale(.94)' }], 180);
        dialog.close();
        closingPreview = false;
        previewTrigger?.focus({ preventScroll: true });
    }
    dialog.querySelector('.preview-close').addEventListener('click', closePreview);
    dialog.addEventListener('cancel', event => { event.preventDefault(); closePreview(); });
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right
            || event.clientY < bounds.top || event.clientY > bounds.bottom) closePreview();
    });

    document.querySelectorAll('.edu-logo, .exp-logo, .proj-logo').forEach(image => {
        image.loading = 'lazy';
        image.decoding = 'async';
        function showFallback() {
            if (image.hidden) return;
            const fallback = document.createElement('span');
            fallback.className = 'logo-placeholder';
            fallback.setAttribute('aria-hidden', 'true');
            fallback.textContent = image.alt.split(/\s+/).map(word => word[0]).slice(0, 2).join('');
            image.hidden = true;
            image.after(fallback);
        }
        image.addEventListener('error', showFallback);
        if (image.complete && image.naturalWidth === 0) showFallback();
    });

});

function renderResume() {
    'use strict';

    const resume = document.getElementById('resume');
    const printButton = document.getElementById('print-resume');

    function element(tag, text = '', className = '') {
        const node = document.createElement(tag);
        node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function link(text, href) {
        const url = new URL(href, window.location.href);
        if (!['https:', 'http:', 'mailto:'].includes(url.protocol)) {
            throw new Error('Unsupported résumé link');
        }
        const node = element('a', text);
        node.href = url.href;
        return node;
    }

    function section(title, className = '') {
        const node = element('section', '', className);
        node.append(element('h2', title));
        return node;
    }

    function bullets(items) {
        const list = element('ul');
        list.append(...items.map(text => element('li', text)));
        return list;
    }

    try {
        // Public résumé data stays in JavaScript, outside HTML View Source.
        const data = {
            "name": "Aastik Sharma",
            "tagline": "Aspiring software developer · Web apps, browser extensions and tools",
            "contact": [
                {
                    "text": "Jaipur, Rajasthan, India"
                },
                {
                    "text": "aastiksharma948@icloud.com",
                    "href": "mailto:aastiksharma948@icloud.com"
                },
                {
                    "text": "aastikz.me",
                    "href": "https://aastikz.me"
                },
                {
                    "text": "github.com/aastiksharma07",
                    "href": "https://github.com/aastiksharma07"
                },
                {
                    "text": "linkedin.com/in/aastiksharma07",
                    "href": "https://linkedin.com/in/aastiksharma07"
                },
                {
                    "text": "x.com/aastiksharma07",
                    "href": "https://x.com/aastiksharma07"
                }
            ],
            "summary": "Computer science student and hands-on web developer building practical web apps, browser extensions and digital products. Experienced in taking projects from idea to a working, deployed website, with additional experience in SEO, research and technical content.",
            "projects": [
                {
                    "name": "TripSplit · Web app",
                    "url": "https://tripsplit.aastikz.me",
                    "urlLabel": "tripsplit.aastikz.me",
                    "bullets": [
                        "Tracks shared group-trip expenses, shows who owes whom and exports reports to PDF and Excel, so friends settle up without manual maths.",
                        "Built with TypeScript, React, TanStack Start, Tailwind CSS and Supabase (PostgreSQL); indexed and monitored with Google Search Console."
                    ]
                },
                {
                    "name": "HerVent · Platform",
                    "url": "https://hervent.in",
                    "urlLabel": "hervent.in",
                    "bullets": [
                        "Anonymous peer-support platform where girls can share what is on their mind and be heard without judgement.",
                        "Built with TypeScript, React, TanStack Start, Tailwind CSS, Supabase and Drizzle ORM; live on its own domain and monitored with Google Search Console."
                    ]
                },
                {
                    "name": "Saheli Fashion · E-store",
                    "url": "https://saheliii.com",
                    "urlLabel": "saheliii.com",
                    "bullets": [
                        "Live online store for a small-batch Indian ethnic wear brand that takes orders, payments and shipping end to end.",
                        "Built with TypeScript, React, TanStack Start, Tailwind CSS and Supabase; integrated Shopify, Razorpay and Shiprocket; tracked with Google Search Console."
                    ]
                },
                {
                    "name": "Neo Page · Browser extension",
                    "url": "https://neopage.aastikz.me",
                    "urlLabel": "neopage.aastikz.me",
                    "bullets": [
                        "Replaces the browser's new tab page with a minimal, distraction-free one that helps users stay focused.",
                        "Hand-coded with JavaScript, HTML and CSS."
                    ]
                },
                {
                    "name": "Techish Blog · Web",
                    "url": "https://techish.aastikz.me",
                    "urlLabel": "techish.aastikz.me",
                    "bullets": [
                        "Tech news blog that published technology updates for readers; not operational as of April 2025.",
                        "Run on Blogger and served from a custom subdomain."
                    ]
                }
            ],
            "experience": [
                {
                    "role": "Content Intern",
                    "company": "Trackier",
                    "dates": "Oct 2025 – Oct 2026",
                    "location": "Noida, India · Remote",
                    "bullets": [
                        "Drafted and contributed 440 content pieces across Trackier, Apptrove and Affnook."
                    ]
                },
                {
                    "role": "Business Journalism Intern",
                    "company": "EmergentX Labs",
                    "dates": "Feb 2025 – May 2025",
                    "location": "Hong Kong SAR · Remote",
                    "bullets": [
                        "Researched and analysed FinTech and AI companies, products and market developments for internal research.",
                        "Turned research findings into concise, decision-useful material for the team."
                    ]
                }
            ],
            "education": [
                {
                    "degree": "Bachelor of Science in Computer Science",
                    "school": "BITS Pilani",
                    "dates": "Sep 2025 – Present",
                    "details": "CGPA: 9.76 / 10"
                },
                {
                    "degree": "Bachelor of Computer Applications (BCA)",
                    "school": "University of Rajasthan",
                    "dates": "Aug 2024 – May 2027",
                    "details": "CGPA: 7.63 / 10"
                },
                {
                    "degree": "ISC (Class 12)",
                    "school": "CISCE",
                    "dates": "May 2024",
                    "details": "Score: 89%"
                }
            ],
            "skills": [
                {
                    "label": "Technical",
                    "text": "TypeScript, JavaScript, React, TanStack Start, Vite, HTML, CSS, Tailwind CSS, SQL (PostgreSQL), browser extensions, SEO"
                },
                {
                    "label": "Tools and platforms",
                    "text": "Supabase, Drizzle ORM, Shopify, Razorpay, Shiprocket, Google Search Console, Blogger"
                },
                {
                    "label": "IT basics",
                    "text": "DNS, custom domains, domain-based email setup and website deployment"
                },
                {
                    "label": "Languages",
                    "text": "English, Hindi, Japanese (JLPT N4 equivalent certified)"
                }
            ]
        };
        const content = document.createDocumentFragment();
        const header = element('header');
        const contact = element('div', '', 'contact');
        data.contact.forEach(item => {
            const node = element('span');
            node.append(item.href ? link(item.text, item.href) : document.createTextNode(item.text));
            contact.append(node);
        });
        header.append(element('h1', data.name), element('p', data.tagline, 'tagline'), contact);
        content.append(header);

        const summary = section('Summary');
        summary.append(element('p', data.summary));
        content.append(summary);

        const projects = section('Projects');
        data.projects.forEach(project => {
            const item = element('div', '', 'item');
            const row = element('div', '', 'row');
            const address = element('span', '', 'when');
            address.append(link(project.urlLabel, project.url));
            row.append(element('b', project.name), address);
            item.append(row, bullets(project.bullets));
            projects.append(item);
        });
        content.append(projects);

        const experience = section('Experience');
        data.experience.forEach(job => {
            const item = element('div', '', 'item');
            const row = element('div', '', 'row');
            const title = element('span');
            title.append(element('b', job.role), document.createTextNode(', '), element('span', job.company));
            row.append(title, element('span', job.dates, 'when'));
            item.append(row, element('div', job.location, 'meta'), bullets(job.bullets));
            experience.append(item);
        });
        content.append(experience);

        const education = section('Education');
        data.education.forEach(course => {
            const item = element('div', '', 'item');
            const row = element('div', '', 'row');
            const title = element('span');
            title.append(element('b', course.degree), document.createTextNode(', '), element('span', course.school));
            row.append(title, element('span', course.dates, 'when'));
            item.append(row, element('div', course.details, 'meta'));
            education.append(item);
        });
        content.append(education);

        const skills = section('Skills and extras', 'skills');
        data.skills.forEach(skill => {
            const row = element('p');
            row.append(element('b', skill.label), element('span', skill.text));
            skills.append(row);
        });
        content.append(skills);

        resume.replaceChildren(content);
        printButton.disabled = false;
        printButton.addEventListener('click', () => window.print());
    } catch {
        const message = element('p', 'The résumé could not be loaded. Please refresh the page.');
        message.setAttribute('role', 'alert');
        resume.replaceChildren(message);
    } finally {
        resume.setAttribute('aria-busy', 'false');
    }
}
