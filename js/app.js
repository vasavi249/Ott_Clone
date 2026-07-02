/**
 * App.js - Page loading, lazy loading scroll-to-top integrations, and rows card rendering
 */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Ensure a session is always active (auto-login demo user handled by Database.init)
    if (window.Database) {
        Database.init(); // ensures demo session is set if missing
    }


    // 2. Hide Loading Screen Spinner
    const loader = document.getElementById("loading-screen");
    if (loader) {
        setTimeout(() => {
            loader.style.opacity = "0";
            loader.style.visibility = "hidden";
        }, 600);
    }

    // 3. Scroll to Top logic
    const scrollTopBtn = document.getElementById("scroll-to-top");
    if (scrollTopBtn) {
        window.addEventListener("scroll", () => {
            if (window.scrollY > 400) {
                scrollTopBtn.classList.add("visible");
            } else {
                scrollTopBtn.classList.remove("visible");
            }
        });

        scrollTopBtn.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    // 4. Lazy loading cards via IntersectionObserver
    initializeLazyLoading();

    // 5. Render Main Dashboard Rows
    renderDashboard();
});

function createCardHtml(item) {
    const detailLink = item.type === "series" ? `series-details.html?id=${item.id}` : `movie-details.html?id=${item.id}`;
    const isInList = Database.isInWishlist(item.id);
    
    // Check if progress exists (for continue watching row)
    let progressHtml = "";
    if (item.progress) {
        const percentage = (item.progress.time / item.progress.duration) * 100;
        progressHtml = `
            <div class="card-progress-container">
                <div class="card-progress-bar" style="width: ${percentage}%"></div>
            </div>
        `;
    }

    return `
        <div class="movie-card skeleton-card-active" data-id="${item.id}" onclick="window.location.href='${detailLink}'">
            <img class="card-poster lazy-poster" data-src="${item.poster}" alt="${item.title}">
            <div class="card-overlay">
                <h3 class="card-title">${item.title}</h3>
                <div class="card-meta-row">
                    <span class="card-rating"><i class="fas fa-star" style="font-size: 8px;"></i> ${item.rating}</span>
                    <span>${item.releaseYear}</span>
                    <span>${item.duration}</span>
                </div>
                <div class="card-actions">
                    <a href="${detailLink}" class="card-play-btn" onclick="event.stopPropagation();"><i class="fas fa-play"></i></a>
                    <button class="card-wishlist-btn wishlist-toggle-btn ${isInList ? 'active' : ''}" data-id="${item.id}" onclick="event.stopPropagation();">
                        <i class="fas ${isInList ? 'fa-check' : 'fa-plus'}"></i>
                    </button>
                </div>
            </div>
            ${progressHtml}
        </div>
    `;
}

function renderRowContainer(rowTitle, items) {
    if (!items || items.length === 0) return "";
    
    const cardList = items.map(item => createCardHtml(item)).join("");
    
    return `
        <div class="category-row">
            <div class="row-header">
                <h2 class="row-title">${rowTitle}</h2>
                <div class="row-nav-buttons">
                    <button class="row-nav-btn prev"><i class="fas fa-chevron-left"></i></button>
                    <button class="row-nav-btn next"><i class="fas fa-chevron-right"></i></button>
                </div>
            </div>
            <div class="cards-scroll-wrapper">
                <div class="cards-container">
                    ${cardList}
                </div>
            </div>
        </div>
    `;
}

function renderDashboard() {
    const dashboard = document.getElementById("dashboard-rows");
    if (!dashboard || !window.Database) return;

    let rowsHtml = "";

    // Continue Watching Row (Active items from progress db)
    const continueItems = Database.getContinueWatching();
    if (continueItems && continueItems.length > 0) {
        rowsHtml += renderRowContainer("Continue Watching", continueItems);
    }

    // Trending Now
    rowsHtml += renderRowContainer("Trending Now", Database.getTrending().slice(0, 24));

    // Latest Releases
    rowsHtml += renderRowContainer("Latest Releases", Database.getLatest().slice(0, 24));

    // English Blockbusters
    rowsHtml += renderRowContainer("Hollywood Blockbusters 🎬", Database.getByLanguage("English").filter(m => m.type === "movie").slice(0, 24));

    // Action & Adventure
    rowsHtml += renderRowContainer("Action & Adventure 💥", Database.getByGenre("Action").slice(0, 24));

    // Sci-Fi Masterpieces
    rowsHtml += renderRowContainer("Sci-Fi Masterpieces 🌌", Database.getByGenre("Sci-Fi").slice(0, 24));

    // Crime & Drama
    rowsHtml += renderRowContainer("Crime & Drama 🕵️", Database.getByGenre("Crime").slice(0, 24));

    // Popular Web Series
    rowsHtml += renderRowContainer("Web Series Originals", Database.getByCategory("series").slice(0, 24));

    // English Web Series
    rowsHtml += renderRowContainer("English Web Series", Database.getByLanguage("English").filter(m => m.type === "series").slice(0, 24));

    // Movies Row
    rowsHtml += renderRowContainer("Popular Movies", Database.getByCategory("movies").slice(0, 24));

    // Sports Highlights
    rowsHtml += renderRowContainer("Sports Live & Replays", Database.getByCategory("sports").slice(0, 24));

    // Kids Corner
    rowsHtml += renderRowContainer("Kids Corner", Database.getByCategory("kids").slice(0, 24));

    // Thriller Category
    rowsHtml += renderRowContainer("Action Thrillers", Database.getByGenre("Action").slice(0, 24));

    dashboard.innerHTML = rowsHtml;

    // Trigger lazy loading observer since new nodes are added
    initializeLazyLoading();
}

function initializeLazyLoading() {
    const lazyImages = document.querySelectorAll(".lazy-poster");
    
    if ("IntersectionObserver" in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const image = entry.target;
                    image.src = image.dataset.src;
                    image.classList.remove("lazy-poster");
                    image.closest(".movie-card").classList.remove("skeleton-card-active");
                    imageObserver.unobserve(image);
                }
            });
        }, {
            rootMargin: "0px 100px 100px 0px" // Load cards slightly before they appear
        });

        lazyImages.forEach(image => {
            imageObserver.observe(image);
        });
    } else {
        // Fallback for older browsers
        lazyImages.forEach(image => {
            image.src = image.dataset.src;
            image.closest(".movie-card").classList.remove("skeleton-card-active");
        });
    }
}
