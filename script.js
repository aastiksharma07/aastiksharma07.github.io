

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
    const eduSlider = document.querySelector('.edu-slider');
    const eduSlides = document.querySelectorAll('.edu-badge');
    let currentSlide = 0;

    if (!eduSlider || eduSlides.length === 0) return;

    function showSlide(index) {
        const length = eduSlides.length;
        eduSlides.forEach((slide, i) => {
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

    eduSlides.forEach((slide, i) => {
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
        eduSlider.classList.add('dragging');
    }

    function onMove(x, y) {
        if (!isDragging) return;
        deltaX = x - startX;
        deltaY = y - startY;
    }

    function onEnd() {
        if (!isDragging) return;
        isDragging = false;
        eduSlider.classList.remove('dragging');

        const absDX = Math.abs(deltaX);
        const absDY = Math.abs(deltaY);
        const dominant = Math.max(absDX, absDY);

        if (dominant >= DRAG_THRESHOLD) {
            if (absDX >= absDY) {
                if (deltaX < 0) {
                    currentSlide = (currentSlide + 1) % eduSlides.length;
                } else {
                    currentSlide = (currentSlide - 1 + eduSlides.length) % eduSlides.length;
                }
            } else {
                if (deltaY < 0) {
                    currentSlide = (currentSlide + 1) % eduSlides.length;
                } else {
                    currentSlide = (currentSlide - 1 + eduSlides.length) % eduSlides.length;
                }
            }
            showSlide(currentSlide);
            didDrag = true;
        }
        deltaX = 0;
        deltaY = 0;
    }

    eduSlider.addEventListener('mousedown', (e) => {
        e.preventDefault();
        onStart(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => onEnd());

    eduSlider.addEventListener('touchstart', (e) => {
        onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    eduSlider.addEventListener('touchmove', (e) => {
        onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    eduSlider.addEventListener('touchend', () => onEnd());
});

