/* ═══════════════════════════════════════════════════════════════════
   PORTFOLIO — script.js
   
   "Pixel Reveal" Intro Animation
   ────────────────────────────────
   The canvas starts completely filled with a grid of black & white
   pixel blocks, hiding the page. After a short pause, the blocks
   fly outward off the edges of the screen. As each block leaves,
   its area becomes transparent, gradually revealing the portfolio
   page underneath.
   
   ★ All tweakable parameters are grouped at the top.
   ═══════════════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    /* ══════════════════════════════════════════════════════════════
       ★ TWEAKABLE PARAMETERS ★
       ══════════════════════════════════════════════════════════════ */

    // ▸ Size of each pixel block (px). Bigger = chunkier retro look.
    const BLOCK_SIZE = 12;

    // ▸ Pause before blocks start flying (ms). Lets user see the
    //   full pixel grid momentarily.
    const INITIAL_PAUSE = 600;

    // ▸ Total time over which blocks are staggered to begin moving (ms).
    //   Longer = more gradual reveal; shorter = faster avalanche.
    const STAGGER_DURATION = 1200;

    // ▸ Speed range for block flight. Each block picks a random speed
    //   between MIN and MAX. Higher = blocks leave faster.
    const SPEED_MIN = 6;
    const SPEED_MAX = 16;

    // ▸ Chance (0–1) that a block is black vs white.
    //   0.5 = even mix; higher = more black blocks.
    const BLACK_RATIO = 0.55;

    // ▸ How far off-screen a block must travel before being removed.
    const OFFSCREEN_MARGIN = 80;

    /* ══════════════════════════════════════════════════════════════
       CANVAS SETUP
       ══════════════════════════════════════════════════════════════ */

    const canvas = document.getElementById('intro-canvas');
    const ctx = canvas.getContext('2d');

    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;

    /* ══════════════════════════════════════════════════════════════
       BLOCK CLASS
       Each block is one square pixel-tile in the covering grid.
       When activated, it picks a random outward direction and flies
       off the screen edge.
       ══════════════════════════════════════════════════════════════ */

    class Block {
        /**
         * @param {number} gx - grid column index
         * @param {number} gy - grid row index
         * @param {number} cx - center x for explosion
         * @param {number} cy - center y for explosion
         */
        constructor(gx, gy, cx, cy) {
            // Position on screen
            this.x = gx * BLOCK_SIZE;
            this.y = gy * BLOCK_SIZE;

            // Size
            this.w = BLOCK_SIZE;
            this.h = BLOCK_SIZE;

            // Color: black or white
            this.color = Math.random() < BLACK_RATIO ? '#000000' : '#ffffff';

            // Flight state
            this.active = false;   // true once it starts moving
            this.gone = false;     // true once it's off-screen

            // Direction: random unit vector pointing outward from center
            const dx = (this.x + this.w / 2) - cx;
            const dy = (this.y + this.h / 2) - cy;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;

            // Normalized direction + random perturbation for organic feel
            this.vx = (dx / dist) + (Math.random() - 0.5) * 0.6;
            this.vy = (dy / dist) + (Math.random() - 0.5) * 0.6;

            // Random speed
            this.speed = SPEED_MIN + Math.random() * (SPEED_MAX - SPEED_MIN);

            // Distance from center → used for stagger timing
            // Blocks near center fly first, edges last (ripple effect)
            this.distFromCenter = dist;
        }

        /** Update position if active */
        update() {
            if (!this.active || this.gone) return;

            this.x += this.vx * this.speed;
            this.y += this.vy * this.speed;

            // Mark as gone when off-screen
            if (
                this.x < -OFFSCREEN_MARGIN ||
                this.x > W + OFFSCREEN_MARGIN ||
                this.y < -OFFSCREEN_MARGIN ||
                this.y > H + OFFSCREEN_MARGIN
            ) {
                this.gone = true;
            }
        }

        /** Draw the block */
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

    /* ══════════════════════════════════════════════════════════════
       CREATE THE GRID OF BLOCKS
       ══════════════════════════════════════════════════════════════ */

    const cols = Math.ceil(W / BLOCK_SIZE);
    const rows = Math.ceil(H / BLOCK_SIZE);
    const blocks = [];

    // Calculate epicenter based on Avatar position
    let epicenterX = W / 2;
    let epicenterY = H / 2;
    
    // Attempt to get exact avatar position
    const avatarEl = document.getElementById('avatar-img');
    if (avatarEl) {
        const rect = avatarEl.getBoundingClientRect();
        if (rect.width > 0) {
            epicenterX = rect.left + rect.width / 2;
            epicenterY = rect.top + rect.height / 2;
        } else {
            // Fallback estimation
            if (W > 900) {
                epicenterX = W * 0.2; // Desktop left side
            } else {
                epicenterY = H - (H * 0.225); // Mobile bottom
            }
        }
    }

    for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
            blocks.push(new Block(gx, gy, epicenterX, epicenterY));
        }
    }

    // Sort by distance from center so we can stagger activation
    // (center blocks activate first → ripple outward)
    const maxDist = Math.max(...blocks.map(b => b.distFromCenter));

    /* ══════════════════════════════════════════════════════════════
       ANIMATION LOOP
       ══════════════════════════════════════════════════════════════ */

    let startTime = null;
    let allGone = false;

    function loop(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;

        // Clear canvas to fully transparent each frame
        ctx.clearRect(0, 0, W, H);

        // After initial pause, start activating blocks in a ripple
        if (elapsed > INITIAL_PAUSE) {
            const flyElapsed = elapsed - INITIAL_PAUSE;

            for (const b of blocks) {
                if (!b.active && !b.gone) {
                    // Activation time based on distance from center
                    // Center blocks go first, edge blocks last
                    const t = (b.distFromCenter / maxDist) * STAGGER_DURATION;
                    if (flyElapsed >= t) {
                        b.active = true;
                    }
                }
            }
        }

        // Update and draw all blocks
        let remaining = 0;
        for (const b of blocks) {
            b.update();
            b.draw();
            if (!b.gone) remaining++;
        }

        // When all blocks are gone, clean up
        if (remaining === 0 && !allGone) {
            allGone = true;
            canvas.classList.add('done');
            return;
        }

        requestAnimationFrame(loop);
    }

    // Kick off
    requestAnimationFrame(loop);

})();
