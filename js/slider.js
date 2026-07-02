/**
 * Slider.js - Manages hero slider transitions, autoplaying videos, and horizontal categories navigation
 */

class HeroSlider {
    constructor() {
        this.container = document.querySelector(".hero-slider-container");
        if (!this.container) return;

        this.slidesData = window.Database ? Database.getTrending().slice(0, 4) : [];
        this.currentIdx = 0;
        this.autoPlayTimer = null;
        this.videoTimer = null;
        
        this.init();
    }

    init() {
        this.renderSlides();
        this.bindEvents();
        this.startAutoplay();
        this.triggerVideoPlayback();
    }

    renderSlides() {
        this.container.innerHTML = "";
        
        // Render slide markup
        const slidesHtml = this.slidesData.map((item, idx) => {
            const detailPage = item.type === "series" ? "series-details.html" : "movie-details.html";
            const isInList = Database.isInWishlist(item.id);
            const videoHtml = item.bgVideoUrl ? `<video class="hero-bg-video" src="${item.bgVideoUrl}" muted playsinline loop></video>` : "";


            return `
                <div class="hero-slide ${idx === 0 ? 'active' : ''}" data-index="${idx}">
                    <div class="hero-media-wrapper">
                        <img class="hero-bg-img" src="${item.backdrop}" alt="${item.title}" loading="lazy">
                        ${videoHtml}
                    </div>

                    <div class="hero-overlay"></div>
                    <div class="hero-content fade-in">
                        <div class="hero-badge-row">
                            <span class="hero-badge rating"><i class="fas fa-star" style="color: #fbbf24;"></i> ${item.rating}</span>
                            <span class="hero-badge">${item.releaseYear}</span>
                            <span class="hero-badge">${item.duration}</span>
                            <span class="hero-badge">${item.genre[0]}</span>
                        </div>
                        <h1 class="hero-title">${item.title}</h1>
                        <p class="hero-description">${item.description}</p>
                        <div class="hero-btn-row">
                            <a href="${detailPage}?id=${item.id}" class="btn btn-primary"><i class="fas fa-play"></i> Watch Now</a>
                            <button class="btn btn-secondary wishlist-toggle-btn ${isInList ? 'active' : ''}" data-id="${item.id}">
                                <i class="fas ${isInList ? 'fa-check' : 'fa-plus'}"></i> 
                                <span class="wishlist-text">${isInList ? 'Added to List' : 'My List'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");

        // Render indicators & controls
        const controlsHtml = `
            <div class="hero-indicators">
                ${this.slidesData.map((_, idx) => `<span class="hero-dot ${idx === 0 ? 'active' : ''}" data-index="${idx}"></span>`).join("")}
            </div>
            <div class="hero-arrows">
                <button class="hero-arrow prev"><i class="fas fa-chevron-left"></i></button>
                <button class="hero-arrow next"><i class="fas fa-chevron-right"></i></button>
            </div>
            <button class="hero-arrow hero-vol-btn"><i class="fas fa-volume-mute"></i></button>
        `;

        this.container.innerHTML = slidesHtml + controlsHtml;
    }

    bindEvents() {
        const prevBtn = this.container.querySelector(".hero-arrow.prev");
        const nextBtn = this.container.querySelector(".hero-arrow.next");
        const dots = this.container.querySelectorAll(".hero-dot");
        const volBtn = this.container.querySelector(".hero-vol-btn");

        if (prevBtn) prevBtn.addEventListener("click", () => this.prevSlide());
        if (nextBtn) nextBtn.addEventListener("click", () => this.nextSlide());
        
        dots.forEach(dot => {
            dot.addEventListener("click", (e) => {
                const idx = parseInt(e.target.dataset.index);
                this.gotoSlide(idx);
            });
        });

        const toggleMute = () => {
            const currentSlide = this.container.querySelector(`.hero-slide[data-index="${this.currentIdx}"]`);
            if (!currentSlide) return;
            const video = currentSlide.querySelector(".hero-bg-video");
            if (video) {
                video.muted = !video.muted;
                if (volBtn) {
                    volBtn.innerHTML = `<i class="fas ${video.muted ? 'fa-volume-mute' : 'fa-volume-up'}"></i>`;
                }
            }
        };

        if (volBtn) {
            volBtn.addEventListener("click", toggleMute);
        }

        const videos = this.container.querySelectorAll(".hero-bg-video");
        videos.forEach(video => {
            video.style.cursor = "pointer";
            video.addEventListener("click", (e) => {
                const currentSlide = e.target.closest('.hero-slide');
                if (currentSlide) {
                    const idx = currentSlide.dataset.index;
                    const item = this.slidesData[idx];
                    const detailPage = item.type === "series" ? "series-details.html" : "movie-details.html";
                    window.location.href = `${detailPage}?id=${item.id}&play=true`;
                }
            });
        });

        // Make the overlay pass clicks to the video
        const overlays = this.container.querySelectorAll(".hero-overlay");
        overlays.forEach(overlay => {
            overlay.style.pointerEvents = "none";
        });

        // Keyboard Support
        window.addEventListener("keydown", (e) => {
            // Check if hero slider is visible on viewport
            const rect = this.container.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > window.innerHeight) return;
            
            if (e.key === "ArrowLeft") {
                this.prevSlide();
            } else if (e.key === "ArrowRight") {
                this.nextSlide();
            }
        });

        // Touch Swipe support
        let startX = 0;
        this.container.addEventListener("touchstart", (e) => {
            startX = e.touches[0].clientX;
        }, { passive: true });

        this.container.addEventListener("touchend", (e) => {
            const endX = e.changedTouches[0].clientX;
            const diffX = startX - endX;
            if (Math.abs(diffX) > 80) {
                if (diffX > 0) this.nextSlide();
                else this.prevSlide();
            }
        }, { passive: true });
    }

    gotoSlide(idx) {
        if (idx === this.currentIdx) return;
        
        // Remove active elements from old slide
        const currentSlide = this.container.querySelector(`.hero-slide[data-index="${this.currentIdx}"]`);
        if (currentSlide) {
            currentSlide.classList.remove("active");
            const video = currentSlide.querySelector(".hero-bg-video");
            if (video) {
                video.pause();
                video.classList.remove("playing");
            }
        }

        // Reset timer states
        this.resetTimers();

        // Update indexes
        this.currentIdx = (idx + this.slidesData.length) % this.slidesData.length;
        
        // Activate new slide elements
        const newSlide = this.container.querySelector(`.hero-slide[data-index="${this.currentIdx}"]`);
        if (newSlide) {
            newSlide.classList.add("active");
        }

        // Update dots
        const dots = this.container.querySelectorAll(".hero-dot");
        dots.forEach((dot, index) => {
            dot.classList.toggle("active", index === this.currentIdx);
        });

        // Sync volume icon
        const volBtn = this.container.querySelector(".hero-vol-btn");
        if (volBtn) {
            volBtn.innerHTML = `<i class="fas fa-volume-mute"></i>`;
        }

        this.startAutoplay();
        this.triggerVideoPlayback();
    }

    prevSlide() {
        this.gotoSlide(this.currentIdx - 1);
    }

    nextSlide() {
        this.gotoSlide(this.currentIdx + 1);
    }

    startAutoplay() {
        this.autoPlayTimer = setInterval(() => {
            this.nextSlide();
        }, 9000); // Swaps slider slides automatically every 9s
    }

    triggerVideoPlayback() {
        // Autoplay background video after 3 seconds on a slide
        this.videoTimer = setTimeout(() => {
            const currentSlide = this.container.querySelector(`.hero-slide[data-index="${this.currentIdx}"]`);
            if (!currentSlide) return;
            
            const video = currentSlide.querySelector(".hero-bg-video");
            if (video) {
                video.muted = true;
                video.currentTime = 0;
                video.play()
                    .then(() => {
                        video.classList.add("playing");
                    })
                    .catch(err => console.log("Autoplay video deferred:", err));
            }
        }, 3000);
    }

    resetTimers() {
        if (this.autoPlayTimer) clearInterval(this.autoPlayTimer);
        if (this.videoTimer) clearTimeout(this.videoTimer);
    }
}

// Carousel rows scroll navigation clicks
function initRowCarousels() {
    document.addEventListener("click", (e) => {
        const btn = e.target.closest(".row-nav-btn");
        if (btn) {
            const categoryRow = btn.closest(".category-row");
            const container = categoryRow.querySelector(".cards-container");
            if (!container) return;

            const scrollAmount = container.clientWidth * 0.75;
            if (btn.classList.contains("prev")) {
                container.scrollBy({ left: -scrollAmount, behavior: "smooth" });
            } else {
                container.scrollBy({ left: scrollAmount, behavior: "smooth" });
            }
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    new HeroSlider();
    initRowCarousels();
});
