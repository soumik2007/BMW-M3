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
        totalFrames: 119,
        width: 1920,
        height: 1080
    },
    e36: {
        title: "BMW M3 E36",
        era: "1992 - 1999",
        hp: 321,
        tq: 258,
        acc: 5.5,
        wt: 1460,
        img: "M3_E36.jpeg",
        totalFrames: 120,
        width: 1920,
        height: 1080
    },
    e46: {
        title: "BMW M3 E46",
        era: "2000 - 2006",
        hp: 343,
        tq: 269,
        acc: 4.8,
        wt: 1495,
        img: "M3_E46.jpeg",
        totalFrames: 119,
        width: 1920,
        height: 1080
    },
    e92: {
        title: "BMW M3 E92",
        era: "2007 - 2013",
        hp: 420,
        tq: 295,
        acc: 4.4,
        wt: 1655,
        img: "M3_E92.jpeg",
        totalFrames: 143,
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
        totalFrames: 120,
        width: 1920,
        height: 1080
    },
    g80: {
        title: "BMW M3 G80",
        era: "2020 - PRESENT",
        hp: 510,
        tq: 479,
        acc: 3.4,
        wt: 1730,
        img: "M3_G80.jpeg",
        totalFrames: 180,
        width: 1920,
        height: 1080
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

/// --- Initialization Variables ---
const caches = {}; // Holds preloaded Image objects for each generation
const currentFrameTrackers = {}; // Interpolated current frame index (float) for LERP
const targetFrameTrackers = {}; // Absolute target frame index (integer) based on scroll
const initializedCanvases = {}; // Flags to track if canvas sizes have been calculated
const sectionOffsets = {}; // Cached vertical offsets to prevent Forced Reflow layout thrashing

// Recalculate static vertical offsets once on load and resize
function updateSectionOffsets() {
    Object.keys(GENERATIONS).forEach(gen => {
        const zone = document.getElementById(gen);
        if (zone) {
            sectionOffsets[gen] = {
                top: zone.offsetTop,
                height: zone.offsetHeight
            };
        }
    });
}

// --- Main Document Event Listeners ---
document.addEventListener("DOMContentLoaded", () => {
    initNavigationScrolls();
    initTelemetryComparison();
    
    // Initialize image caches and frame trackers for all 6 generations
    Object.keys(GENERATIONS).forEach(gen => {
        caches[gen] = [];
        currentFrameTrackers[gen] = 0;
        targetFrameTrackers[gen] = 0;
        initializedCanvases[gen] = false;
        
        // Speculative preloading: Preload the first 5 frames immediately
        preloadGenFrames(gen, 0, 5);
    });

    // Handle canvas resizing
    window.addEventListener("resize", () => {
        updateSectionOffsets();
        resizeAllCanvases();
    });
    
    // Recalculate offsets once assets are fully loaded and layout has settled
    window.addEventListener("load", updateSectionOffsets);
    updateSectionOffsets();

    // Start high-performance RequestAnimationFrame Loop
    requestAnimationFrame(renderLoop);
    
    // Set up Scroll and Intersection observers
    initScrollObservers();
});

// --- High-Performance LERP Canvas Render Loop ---
function renderLoop() {
    let activeGen = null;
    const viewHeight = window.innerHeight;
    
    Object.keys(GENERATIONS).forEach(gen => {
        const offset = sectionOffsets[gen];
        if (!offset) return;
        
        // Calculate viewport-relative bounding box coordinates mathematically.
        // This is 100% equivalent to getBoundingClientRect() but avoids browser layout reflow.
        const rectTop = offset.top - window.scrollY;
        const rectBottom = (offset.top + offset.height) - window.scrollY;
        const rectHeight = offset.height;
        
        // Check if the scroll zone is actively in the viewport
        if (rectTop <= viewHeight && rectBottom >= 0) {
            // Set active dot only if the section covers the viewport center point
            const midpoint = viewHeight / 2;
            if (rectTop <= midpoint && rectBottom >= midpoint) {
                activeGen = gen;
            }
            
            // Calculate viewport-relative scroll progress
            // progress goes from 0 (entering bottom) to 1 (exiting top)
            const enterPoint = viewHeight + rectHeight / 2;
            const exitPoint = -rectHeight / 2;
            const sectionCenter = rectTop + rectHeight / 2;
            
            let scrollProgress = (enterPoint - sectionCenter) / (enterPoint - exitPoint);
            scrollProgress = Math.max(0, Math.min(1, scrollProgress));
            
            // Map scroll progress to a visible viewport window:
            // The animation remains on the starting frame (frame 0) until the section is 30% visible (scrollProgress = 0.15)
            // and completes its rotation and morph exactly at the halfway mark for a balanced feel (scrollProgress = 0.50)
            const startScroll = 0.15;
            const endScroll = 0.50;
            let animProgress = 0;
            if (scrollProgress > startScroll) {
                animProgress = (scrollProgress - startScroll) / (endScroll - startScroll);
            }
            animProgress = Math.max(0, Math.min(1, animProgress));
            
            const totalFrames = GENERATIONS[gen].totalFrames;
            const targetFrame = Math.floor(animProgress * (totalFrames - 1));
            targetFrameTrackers[gen] = targetFrame;
            
            // Core frame cache loader: Load remaining frames once section is in focus
            ensureGenFramesLoaded(gen, targetFrame);
            
            // Fade overlays and float elements in based on viewport progress
            updateOverlayStates(gen, scrollProgress);
        } else {
            // Keep target clamped to boundaries when out of focus
            if (rectTop > viewHeight) {
                targetFrameTrackers[gen] = 0;
            } else if (rectBottom < 0) {
                targetFrameTrackers[gen] = GENERATIONS[gen].totalFrames - 1;
            }
        }
        
        // Linear Interpolation (LERP) Smoothing: smooths out scrollwheel notches
        const lerpFactor = 0.35; // Smoothness factor
        const frameDiff = targetFrameTrackers[gen] - currentFrameTrackers[gen];
        
        if (Math.abs(frameDiff) > 0.05) {
            currentFrameTrackers[gen] += frameDiff * lerpFactor;
            
            // Draw current frame on canvas
            drawGenFrame(gen, Math.round(currentFrameTrackers[gen]));
        }
    });
    
    // Update active state of fixed Sidebar Navigation Dots
    updateActiveNavigation(activeGen);
    
    requestAnimationFrame(renderLoop);
}

// --- Dynamic Spec preloader & Cache Manager ---
function preloadGenFrames(gen, start, count) {
    const totalFrames = GENERATIONS[gen].totalFrames;
    const end = Math.min(totalFrames, start + count);
    
    for (let i = start; i < end; i++) {
        if (!caches[gen][i]) {
            const img = new Image();
            const frameNumStr = String(i).padStart(3, '0');
            img.src = `frames/${gen}/frame_${frameNumStr}.webp`;
            
            // Store reference in our cache
            caches[gen][i] = {
                image: img,
                loaded: false
            };
            
            img.onload = () => {
                caches[gen][i].loaded = true;
            };
        }
    }
}

// Speculative frame chunk preloading based on current scroll target
function ensureGenFramesLoaded(gen, currentTarget) {
    const totalFrames = GENERATIONS[gen].totalFrames;
    const cache = caches[gen];
    const preloadBuffer = 35; // Preload up to 35 frames ahead
    
    // Check if frames in the buffer are loaded
    let missingFrames = 0;
    const checkEnd = Math.min(totalFrames, currentTarget + preloadBuffer);
    
    for (let i = currentTarget; i < checkEnd; i++) {
        if (!cache[i] || !cache[i].loaded) {
            missingFrames++;
        }
    }
    
    // Toggle the preloader overlay based on cache saturation
    const spinner = document.getElementById(`loader-${gen}`);
    if (spinner) {
        if (missingFrames > 5) {
            spinner.classList.add("visible");
        } else {
            spinner.classList.remove("visible");
        }
    }
    
    // Trigger bulk preload request for this chunk
    preloadGenFrames(gen, currentTarget, preloadBuffer);
}

// --- Canvas Resizing and High-DPI Rendering ---
function resizeAllCanvases() {
    Object.keys(GENERATIONS).forEach(gen => {
        const canvas = document.getElementById(`canvas-${gen}`);
        if (!canvas) return;
        
        const container = canvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        // High-DPI screen adjustments (Retina/4K)
        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        
        const ctx = canvas.getContext("2d");
        ctx.scale(dpr, dpr);
        
        initializedCanvases[gen] = true;
        
        // Force redraw on resize if animation is idle
        drawGenFrame(gen, Math.round(currentFrameTrackers[gen]));
    });
}

// --- Dynamic Drawing logic on HTML5 Canvas ---
function drawGenFrame(gen, frameIdx) {
    const canvas = document.getElementById(`canvas-${gen}`);
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    const imgObj = caches[gen][frameIdx];
    
    if (imgObj && imgObj.loaded) {
        // Draw optimized image onto canvas with cover styling
        drawImageCover(ctx, imgObj.image, canvas.width / (window.devicePixelRatio || 1), canvas.height / (window.devicePixelRatio || 1));
    }
}

// Emulates CSS 'object-fit: cover' inside canvas context
function drawImageCover(ctx, img, w, h) {
    const imgWidth = img.width;
    const imgHeight = img.height;
    
    const scale = Math.max(w / imgWidth, h / imgHeight);
    
    const nw = imgWidth * scale;
    const nh = imgHeight * scale;
    
    const cx = (w - nw) / 2;
    const cy = (h - nh) / 2;
    
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, cx, cy, nw, nh);
}

// --- Telemetry Specs State Overlay Controllers ---
function updateOverlayStates(gen, progress) {
    const card = document.getElementById(`card-${gen}`);
    const title = document.getElementById(`title-${gen}`);
    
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
        // Fade out on exit or entrance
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
    const dots = document.querySelectorAll(".side-dot");
    const navLinks = document.querySelectorAll("#navbar a");
    
    dots.forEach(dot => {
        const icon = dot.querySelector('.material-symbols-outlined');
        if (!icon) return;
        
        if (dot.dataset.gen === (activeGen || "hero")) {
            dot.classList.add("scale-125");
            icon.classList.add("text-[#0066b1]");
            icon.classList.remove("text-on-surface-variant/30");
            icon.style.variationSettings = "'FILL' 1";
        } else {
            dot.classList.remove("scale-125");
            icon.classList.remove("text-[#0066b1]");
            icon.classList.add("text-on-surface-variant/30");
            icon.style.variationSettings = "'FILL' 0";
        }
    });

    // Shrink navbar on scroll
    const navbar = document.getElementById("navbar");
    if (navbar) {
        if (window.scrollY > 80) {
            navbar.classList.add("bg-black/85");
            navbar.classList.add("h-16");
            navbar.classList.remove("h-20");
        } else {
            navbar.classList.remove("bg-black/85");
            navbar.classList.add("h-20");
            navbar.classList.remove("h-16");
        }
    }
}

function initScrollObservers() {
    // Observer to handle loading state based on general viewport proximity
    const options = {
        root: null,
        rootMargin: "300px 0px", // Trigger frame loading slightly before the section scrolls in
        threshold: 0.01
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const zoneId = entry.target.id;
                // Preload a small initial chunk (e.g., first 15 frames) to make it ready for scroll entry.
                // The dynamic scroller's LERP loop will load the rest as needed.
                preloadGenFrames(zoneId, 5, 15);
            }
        });
    }, options);
    
    Object.keys(GENERATIONS).forEach(gen => {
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


