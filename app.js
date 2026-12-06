/* ==========================================================================
   BMW M3 Evolution - Core Engine & Interactive Logic (Generations)
   ========================================================================== */

// --- Global Specifications & Telemetry Database ---
const GENERATIONS = {
    e30: {
        title: "BMW M3 E30",
        era: "1986 - 1991",
        hp: 200,
        tq: 177,
        acc: 6.7,
        wt: 1200,
        img: "M3_E30.jpeg",
        totalFrames: 97,
        width: 1280,
        height: 720
    },
    e36: {
        title: "BMW M3 E36",
        era: "1992 - 1999",
        hp: 321,
        tq: 258,
        acc: 5.5,
        wt: 1460,
        img: "M3_E36.jpeg",
        totalFrames: 97,
        width: 1280,
        height: 720
    },
    e46: {
        title: "BMW M3 E46",
        era: "2000 - 2006",
        hp: 343,
        tq: 269,
        acc: 4.8,
        wt: 1495,
        img: "M3_E46.jpeg",
        totalFrames: 97,
        width: 1280,
        height: 720
    },
    e92: {
        title: "BMW M3 E92",
        era: "2007 - 2013",
        hp: 420,
        tq: 295,
        acc: 4.4,
        wt: 1655,
        img: "M3_E92.jpeg",
        totalFrames: 171,
        width: 1280,
        height: 720
    },
    f80: {
        title: "BMW M3 F80",
        era: "2014 - 2018",
        hp: 431,
        tq: 406,
        acc: 4.1,
        wt: 1595,
        img: "M3_F80.jpeg",
        totalFrames: 97,
        width: 1280,
        height: 720
    },
    g80: {
        title: "BMW M3 G80",
        era: "2020 - PRESENT",
        hp: 510,
        tq: 479,
        acc: 3.4,
        wt: 1730,
        img: "M3_G80.jpeg",
        totalFrames: 146,
        width: 1280,
        height: 720
    }
};

// Global telemetry maximums for comparison matrix bar sizing
const MAX_SPECS = {
    hp: 550, // BHP max (M3 CS / Comp)
    tq: 500, // LB-FT max
    acc_min: 3.0, // Best possible acceleration for mapping
    acc_max: 7.0, // Slowest reference acceleration
    wt: 1800 // KG max
};

// --- Initialization Variables ---
const GEN_ORDER = Object.keys(GENERATIONS);
const caches = {}; // Holds preloaded & decoded Image objects for each generation
const currentFrameTrackers = {}; // Interpolated current frame index (float) for LERP
const targetFrameTrackers = {}; // Absolute target frame index (integer) based on scroll
const lastDrawnFrame = {}; // Tracks the last frame index drawn to each canvas
const lastRequestedFrame = {}; // Tracks the last rounded target frame requested for each canvas

// Cached Canvas & DOM references to eliminate per-frame DOM queries
const canvasRefs = {};
const domRefs = {
    cards: {},
    titles: {},
    loaders: {},
    dots: [],
    navbar: null
};

let cachedViewHeight = window.innerHeight;
let cachedDpr = Math.min(window.devicePixelRatio || 1, 1.5);
let lastActiveGen = "__init__";
let lastNavbarScrolled = null;

// --- Priority Concurrency-Limited Frame Loader & Async Decoder ---
const MAX_CONCURRENT_LOADS = 10;
const TOTAL_FRAMES_ALL = GEN_ORDER.reduce((sum, gen) => sum + GENERATIONS[gen].totalFrames, 0);
let completedFramesCount = 0;
let windowLoaded = document.readyState === "complete";
let preloaderDismissed = false;
let activeLoads = 0;
const highPriorityQueue = [];
const normalQueue = [];

let preloaderRefs = null;
function getPreloaderRefs() {
    if (!preloaderRefs) {
        preloaderRefs = {
            root: document.getElementById("m3-preloader"),
            clipRect: document.getElementById("e30-clip-rect"),
            bar: document.getElementById("m3-loader-bar"),
            pct: document.getElementById("m3-loader-pct"),
            count: document.getElementById("m3-loader-count")
        };
    }
    return preloaderRefs;
}

function updatePreloaderUI() {
    if (preloaderDismissed) return;
    const refs = getPreloaderRefs();
    if (!refs.root) return;

    const progress = Math.min(1, completedFramesCount / TOTAL_FRAMES_ALL);
    const pct = Math.round(progress * 100);

    if (refs.clipRect) refs.clipRect.setAttribute("width", String(progress * 440));
    if (refs.bar) refs.bar.style.width = `${pct}%`;
    if (refs.pct) refs.pct.textContent = String(pct);
    if (refs.count) refs.count.textContent = `(${completedFramesCount} / ${TOTAL_FRAMES_ALL})`;
}

function tryDismissPreloader() {
    if (preloaderDismissed) return;
    if (!windowLoaded || completedFramesCount < TOTAL_FRAMES_ALL) return;

    preloaderDismissed = true;
    const refs = getPreloaderRefs();

    // Ensure every canvas renders its initial frame before revealing the page
    GEN_ORDER.forEach(gen => drawGenFrame(gen, Math.round(currentFrameTrackers[gen]), true));

    if (refs.root) {
        refs.root.classList.add("loaded");
        setTimeout(() => {
            refs.root.style.display = "none";
        }, 650);
    }
    document.body.classList.remove("overflow-hidden");
}

window.addEventListener("load", () => {
    windowLoaded = true;
    tryDismissPreloader();
});

function queueFrame(gen, frameIdx, highPriority = false) {
    const totalFrames = GENERATIONS[gen].totalFrames;
    if (frameIdx < 0 || frameIdx >= totalFrames) return;
    if (caches[gen][frameIdx]) return; // Already queued, loading, or ready

    caches[gen][frameIdx] = {
        image: null,
        status: "queued"
    };

    const task = { gen, frameIdx };
    if (highPriority) {
        highPriorityQueue.push(task);
    } else {
        normalQueue.push(task);
    }
    processPreloadQueue();
}

function processPreloadQueue() {
    while (activeLoads < MAX_CONCURRENT_LOADS && (highPriorityQueue.length > 0 || normalQueue.length > 0)) {
        const task = highPriorityQueue.length > 0 ? highPriorityQueue.shift() : normalQueue.shift();
        if (!task) break;

        const { gen, frameIdx } = task;
        const entry = caches[gen][frameIdx];
        if (!entry || entry.status !== "queued") continue;

        entry.status = "loading";
        activeLoads++;

        const img = new Image();
        img.decoding = "async";
        const frameNumStr = String(frameIdx).padStart(3, "0");

        let loadDone = false;
        const finishLoad = (status) => {
            if (loadDone) return;
            loadDone = true;
            entry.status = status;
            activeLoads = Math.max(0, activeLoads - 1);
            completedFramesCount++;

            updatePreloaderUI();

            if (status === "ready") {
                // If the user is currently near this frame and canvas was showing a fallback, update it
                const currentRounded = Math.round(currentFrameTrackers[gen]);
                if (Math.abs(frameIdx - currentRounded) <= 2 && lastDrawnFrame[gen] !== currentRounded) {
                    drawGenFrame(gen, currentRounded, true);
                }
            }

            if (completedFramesCount >= TOTAL_FRAMES_ALL) {
                tryDismissPreloader();
            }

            processPreloadQueue();
        };

        img.onload = () => {
            entry.image = img;
            // Decode off the main thread before marking ready (with 2s safety timeout)
            if (typeof img.decode === "function") {
                Promise.race([
                    img.decode(),
                    new Promise(resolve => setTimeout(resolve, 2000))
                ]).then(() => finishLoad("ready"), () => finishLoad("ready"));
            } else {
                finishLoad("ready");
            }
        };

        img.onerror = () => {
            finishLoad("error");
        };

        img.src = `frames/${gen}/frame_${frameNumStr}.webp`;
    }
}

// --- Main Document Event Listeners and Position Cachers ---
let sectionPositionsCached = false;
function cacheSectionPositions() {
    GEN_ORDER.forEach(gen => {
        const zone = document.getElementById(gen);
        if (zone) {
            GENERATIONS[gen].offsetTop = zone.offsetTop;
            GENERATIONS[gen].offsetHeight = zone.offsetHeight;
        }
    });
    sectionPositionsCached = true;
}

function cacheDomReferences() {
    domRefs.navbar = document.getElementById("navbar");
    domRefs.dots = Array.from(document.querySelectorAll(".side-dot")).map(dot => ({
        el: dot,
        gen: dot.dataset.gen,
        icon: dot.querySelector(".material-symbols-outlined")
    }));

    GEN_ORDER.forEach(gen => {
        domRefs.cards[gen] = document.getElementById(`card-${gen}`);
        domRefs.titles[gen] = document.getElementById(`title-${gen}`);
        domRefs.loaders[gen] = document.getElementById(`loader-${gen}`);

        const canvas = document.getElementById(`canvas-${gen}`);
        if (canvas) {
            canvasRefs[gen] = {
                canvas,
                ctx: canvas.getContext("2d", { alpha: false }),
                width: 0,
                height: 0
            };
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    cacheDomReferences();
    initNavigationScrolls();
    initTelemetryComparison();

    // Initialize image caches and frame trackers for all 6 generations
    GEN_ORDER.forEach(gen => {
        caches[gen] = [];
        currentFrameTrackers[gen] = 0;
        targetFrameTrackers[gen] = 0;
        lastDrawnFrame[gen] = -1;
        lastRequestedFrame[gen] = -1;

        // Immediately queue frame 0 so every section has an instant poster frame
        queueFrame(gen, 0, true);
    });

    // Queue initial frames & keyframes for the first two generations
    preloadGenFrames("e30", 0, 20, true);
    preloadGenKeyframes("e30", 8);
    preloadGenKeyframes("e36", 12);

    // Handle canvas resizing and position caching (debounced)
    let resizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            cachedViewHeight = window.innerHeight;
            cachedDpr = Math.min(window.devicePixelRatio || 1, 1.5);
            resizeAllCanvases();
            cacheSectionPositions();
        }, 100);
    }, { passive: true });

    resizeAllCanvases();
    cacheSectionPositions();

    // Start high-performance RequestAnimationFrame Loop
    requestAnimationFrame(renderLoop);

    // Set up Scroll and Intersection observers
    initScrollObservers();

    // Start gentle background preloading once initial paint settles
    scheduleBackgroundPreload();
});

// --- High-Performance LERP Canvas Render Loop ---
function renderLoop() {
    let activeGen = null;

    if (!sectionPositionsCached) {
        cacheSectionPositions();
    }

    const viewHeight = cachedViewHeight;
    const scrollY = window.scrollY;
    const midpoint = viewHeight / 2;

    for (let g = 0; g < GEN_ORDER.length; g++) {
        const gen = GEN_ORDER[g];
        const genData = GENERATIONS[gen];
        const offsetTop = genData.offsetTop;
        const height = genData.offsetHeight;
        if (offsetTop === undefined || height === undefined) continue;

        const rectTop = offsetTop - scrollY;
        const rectBottom = rectTop + height;

        // Check if the scroll zone is actively in the viewport
        if (rectTop <= viewHeight && rectBottom >= 0) {
            if (rectTop <= midpoint && rectBottom >= midpoint) {
                activeGen = gen;
            }

            // Calculate viewport-relative scroll progress (0 entering bottom -> 1 exiting top)
            const enterPoint = viewHeight + height / 2;
            const exitPoint = -height / 2;
            const sectionCenter = rectTop + height / 2;

            let scrollProgress = (enterPoint - sectionCenter) / (enterPoint - exitPoint);
            scrollProgress = scrollProgress < 0 ? 0 : (scrollProgress > 1 ? 1 : scrollProgress);

            const startScroll = 0.15;
            const endScroll = 0.50;
            let animProgress = 0;
            if (scrollProgress > startScroll) {
                animProgress = (scrollProgress - startScroll) / (endScroll - startScroll);
                if (animProgress > 1) animProgress = 1;
            }

            const totalFrames = genData.totalFrames;
            const targetFrame = Math.floor(animProgress * (totalFrames - 1));
            targetFrameTrackers[gen] = targetFrame;

            // Load frames ahead of current scroll target
            ensureGenFramesLoaded(gen, targetFrame);

            // Lookahead: if halfway through this section, start warming the next generation
            if (animProgress > 0.45 && g + 1 < GEN_ORDER.length) {
                preloadGenFrames(GEN_ORDER[g + 1], 0, 20, false);
            }

            updateOverlayStates(gen, scrollProgress);
        } else {
            if (rectTop > viewHeight) {
                targetFrameTrackers[gen] = 0;
            } else if (rectBottom < 0) {
                targetFrameTrackers[gen] = genData.totalFrames - 1;
            }
        }

        // Linear Interpolation (LERP) Smoothing: smooths out scrollwheel notches
        const lerpFactor = 0.35;
        const frameDiff = targetFrameTrackers[gen] - currentFrameTrackers[gen];

        if (Math.abs(frameDiff) > 0.05) {
            currentFrameTrackers[gen] += frameDiff * lerpFactor;
            const roundedFrame = Math.round(currentFrameTrackers[gen]);
            if (roundedFrame !== lastRequestedFrame[gen]) {
                lastRequestedFrame[gen] = roundedFrame;
                drawGenFrame(gen, roundedFrame, false);
            }
        }
    }

    // Only touch DOM when active generation or navbar scroll threshold actually changes
    if (activeGen !== lastActiveGen) {
        lastActiveGen = activeGen;
        updateActiveNavigation(activeGen);
    }

    const isNavbarScrolled = scrollY > 80;
    if (isNavbarScrolled !== lastNavbarScrolled) {
        lastNavbarScrolled = isNavbarScrolled;
        updateNavbarState(isNavbarScrolled);
    }

    requestAnimationFrame(renderLoop);
}

// --- Dynamic Spec Preloader & Cache Manager ---
function preloadGenFrames(gen, start, count, highPriority = false) {
    const totalFrames = GENERATIONS[gen].totalFrames;
    const end = Math.min(totalFrames, start + count);

    for (let i = start; i < end; i++) {
        queueFrame(gen, i, highPriority);
    }
}

function preloadGenKeyframes(gen, step = 10) {
    const totalFrames = GENERATIONS[gen].totalFrames;
    for (let i = 0; i < totalFrames; i += step) {
        queueFrame(gen, i, false);
    }
}

function scheduleBackgroundPreload() {
    // Queue all remaining frames immediately so the E30 preloader finishes as fast as possible
    GEN_ORDER.forEach(gen => {
        const total = GENERATIONS[gen].totalFrames;
        for (let i = 0; i < total; i++) {
            queueFrame(gen, i, false);
        }
    });
}

// Speculative frame chunk preloading based on current scroll target
function ensureGenFramesLoaded(gen, currentTarget) {
    const totalFrames = GENERATIONS[gen].totalFrames;
    const cache = caches[gen];

    // Queue immediate window around currentTarget with high priority
    const backStart = Math.max(0, currentTarget - 4);
    const aheadEnd = Math.min(totalFrames, currentTarget + 28);
    for (let i = currentTarget; i < aheadEnd; i++) {
        queueFrame(gen, i, true);
    }
    for (let i = currentTarget - 1; i >= backStart; i--) {
        queueFrame(gen, i, true);
    }

    // Ensure spinner stays hidden (nearest-frame fallback handles seamless playback)
    const spinner = domRefs.loaders[gen];
    if (spinner && spinner.classList.contains("visible")) {
        spinner.classList.remove("visible");
    }
}

// --- Canvas Resizing and High-DPI Rendering ---
function resizeAllCanvases() {
    GEN_ORDER.forEach(gen => {
        const ref = canvasRefs[gen];
        if (!ref) return;

        const container = ref.canvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;

        ref.width = width;
        ref.height = height;
        ref.canvas.width = Math.round(width * cachedDpr);
        ref.canvas.height = Math.round(height * cachedDpr);

        ref.ctx.setTransform(cachedDpr, 0, 0, cachedDpr, 0, 0);

        // Force redraw on resize
        drawGenFrame(gen, Math.round(currentFrameTrackers[gen]), true);
    });
}

// --- Dynamic Drawing logic on HTML5 Canvas ---
function findNearestReadyFrame(cache, frameIdx, totalFrames) {
    const exact = cache[frameIdx];
    if (exact && exact.status === "ready") return frameIdx;

    const maxSearch = 30;
    for (let offset = 1; offset <= maxSearch; offset++) {
        const prev = frameIdx - offset;
        if (prev >= 0 && cache[prev] && cache[prev].status === "ready") {
            return prev;
        }
        const next = frameIdx + offset;
        if (next < totalFrames && cache[next] && cache[next].status === "ready") {
            return next;
        }
    }
    return -1;
}

function drawGenFrame(gen, frameIdx, force = false) {
    const ref = canvasRefs[gen];
    if (!ref || ref.width === 0 || ref.height === 0) return;

    const cache = caches[gen];
    const totalFrames = GENERATIONS[gen].totalFrames;
    const readyIdx = findNearestReadyFrame(cache, frameIdx, totalFrames);

    if (readyIdx === -1) return;
    if (!force && readyIdx === lastDrawnFrame[gen]) return;

    lastDrawnFrame[gen] = readyIdx;
    drawImageCover(ref.ctx, cache[readyIdx].image, ref.width, ref.height);
}

// Emulates CSS 'object-fit: cover' inside canvas context
function drawImageCover(ctx, img, w, h) {
    const imgWidth = img.naturalWidth || img.width;
    const imgHeight = img.naturalHeight || img.height;
    if (!imgWidth || !imgHeight) return;

    const scale = Math.max(w / imgWidth, h / imgHeight);
    const nw = imgWidth * scale;
    const nh = imgHeight * scale;
    const cx = (w - nw) * 0.5;
    const cy = (h - nh) * 0.5;

    ctx.drawImage(img, cx, cy, nw, nh);
}

// --- Telemetry Specs State Overlay Controllers ---
function updateOverlayStates(gen, progress) {
    const card = domRefs.cards[gen];
    const title = domRefs.titles[gen];

    // Fade in overlays when section is centered in the viewport
    if (progress > 0.20 && progress < 0.80) {
        if (card && !card.classList.contains("visible")) {
            card.classList.add("visible");
            triggerSpecCounters(gen);
        }
        if (title && !title.classList.contains("visible")) {
            title.classList.add("visible");
        }
    } else {
        if (card && card.classList.contains("visible")) {
            card.classList.remove("visible");
        }
        if (title && title.classList.contains("visible")) {
            title.classList.remove("visible");
        }
    }
}

// Roll up dynamic numerical specification counters
const activeCounters = {};
function triggerSpecCounters(gen) {
    if (activeCounters[gen]) return; // Only trigger counter sequence once
    activeCounters[gen] = true;
    
    if (gen === 'e30') {
        animateValue(document.getElementById("val-e30-hp"), 0, 200, 1400);
        animateValue(document.getElementById("val-e30-wt"), 0, 1200, 1600);
    } else if (gen === 'e36') {
        animateValue(document.getElementById("val-e36-hp"), 0, 321, 1400);
        animateValue(document.getElementById("val-e36-tq"), 0, 258, 1400);
    } else if (gen === 'e46') {
        animateValue(document.getElementById("val-e46-hp"), 0, 343, 1400);
    } else if (gen === 'e92') {
        animateValue(document.getElementById("val-e92-hp"), 0, 420, 1400);
    } else if (gen === 'f80') {
        animateValue(document.getElementById("val-f80-tq"), 0, 406, 1400);
    } else if (gen === 'g80') {
        animateValue(document.getElementById("val-g80-hp"), 0, 510, 1400);
    }
}

function animateValue(element, start, end, duration) {
    if (!element) return;
    
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        
        // Easing function: Cubic Out for a smooth deceleration look
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        const val = Math.floor(easedProgress * (end - start) + start);
        
        element.innerText = val;
        
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            element.innerText = end;
        }
    };
    
    window.requestAnimationFrame(step);
}

// --- Timeline & Header active navigations ---
function initNavigationScrolls() {
    // Top logo click jumps back to hero intro
    const logo = document.querySelector(".logo-text");
    if (logo) {
        logo.parentElement.addEventListener("click", (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    // Sidebar dots anchor jumps
    document.querySelectorAll(".side-dot").forEach(dot => {
        dot.addEventListener("click", (e) => {
            e.preventDefault();
            const gen = dot.dataset.gen;
            if (gen === "hero") {
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
                const zone = document.getElementById(gen);
                if (zone) {
                    // Scroll target section into view smoothly
                    zone.scrollIntoView({ behavior: "smooth" });
                }
            }
        });
    });
}

function updateActiveNavigation(activeGen) {
    const targetGen = activeGen || "hero";
    for (let i = 0; i < domRefs.dots.length; i++) {
        const { el, gen, icon } = domRefs.dots[i];
        if (!icon) continue;

        if (gen === targetGen) {
            el.classList.add("scale-125");
            icon.classList.add("text-[#0066b1]");
            icon.classList.remove("text-on-surface-variant/30");
            icon.style.variationSettings = "'FILL' 1";
        } else {
            el.classList.remove("scale-125");
            icon.classList.remove("text-[#0066b1]");
            icon.classList.add("text-on-surface-variant/30");
            icon.style.variationSettings = "'FILL' 0";
        }
    }
}

function updateNavbarState(isScrolled) {
    const navbar = domRefs.navbar;
    if (!navbar) return;
    if (isScrolled) {
        navbar.classList.add("bg-black/85", "h-16");
        navbar.classList.remove("h-20");
    } else {
        navbar.classList.remove("bg-black/85", "h-16");
        navbar.classList.add("h-20");
    }
}

function initScrollObservers() {
    // Observer to warm up frames well before a generation section enters the viewport
    const options = {
        root: null,
        rootMargin: "800px 0px",
        threshold: 0.01
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const zoneId = entry.target.id;
                preloadGenFrames(zoneId, 0, 30, true);
                preloadGenKeyframes(zoneId, 6);
            }
        });
    }, options);

    GEN_ORDER.forEach(gen => {
        const zone = document.getElementById(gen);
        if (zone) observer.observe(zone);
    });
}

// --- Dynamic Telemetry Comparison Matrix Logic ---
let activeCompareA = "e30";
let activeCompareB = "g80";

function initTelemetryComparison() {
    const selectorA = document.getElementById("selector-a");
    const selectorB = document.getElementById("selector-b");
    
    if (!selectorA || !selectorB) return;
    
    // Left Deck updates
    selectorA.querySelectorAll(".selector-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            selectorA.querySelectorAll(".selector-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeCompareA = btn.dataset.gen;
            updateComparisonDeck("a", activeCompareA);
        });
    });
    
    // Right Deck updates
    selectorB.querySelectorAll(".selector-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            selectorB.querySelectorAll(".selector-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeCompareB = btn.dataset.gen;
            updateComparisonDeck("b", activeCompareB);
        });
    });
    
    // Run initial deck comparison draw
    updateComparisonDeck("a", activeCompareA);
    updateComparisonDeck("b", activeCompareB);
}

function updateComparisonDeck(deck, gen) {
    const data = GENERATIONS[gen];
    
    // Header updates
    document.getElementById(`title-compare-${deck}`).innerText = data.title;
    document.getElementById(`era-compare-${deck}`).innerText = data.era;
    
    // Visual fallback swaps
    const imgNode = document.getElementById(`img-compare-${deck}`);
    imgNode.style.opacity = 0;
    setTimeout(() => {
        imgNode.src = data.img;
        imgNode.style.opacity = 0.85;
    }, 300);
    
    // Specs Text and Metrics progress fill bars
    document.getElementById(`val-comp-${deck}-hp`).innerText = `${data.hp} BHP`;
    document.getElementById(`val-comp-${deck}-tq`).innerText = `${data.tq} LB-FT`;
    document.getElementById(`val-comp-${deck}-acc`).innerText = `${data.acc} SEC`;
    document.getElementById(`val-comp-${deck}-wt`).innerText = `${data.wt} KG`;
    
    // Progress sizes
    const hpPct = Math.min(100, (data.hp / MAX_SPECS.hp) * 100);
    const tqPct = Math.min(100, (data.tq / MAX_SPECS.tq) * 100);
    
    // Acceleration uses inverse progress (lower acceleration is faster, meaning a bigger bar size)
    const accRange = MAX_SPECS.acc_max - MAX_SPECS.acc_min;
    const accPct = Math.min(100, Math.max(10, ((MAX_SPECS.acc_max - data.acc) / accRange) * 100));
    
    const wtPct = Math.min(100, (data.wt / MAX_SPECS.wt) * 100);
    
    // Animate bars into view
    setTimeout(() => {
        document.getElementById(`bar-comp-${deck}-hp`).style.width = `${hpPct}%`;
        document.getElementById(`bar-comp-${deck}-tq`).style.width = `${tqPct}%`;
        document.getElementById(`bar-comp-${deck}-acc`).style.width = `${accPct}%`;
        document.getElementById(`bar-comp-${deck}-wt`).style.width = `${wtPct}%`;
    }, 100);
}


