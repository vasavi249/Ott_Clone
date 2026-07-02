/**
 * Search.js - Implements debounced query filtering, live suggestion lists, and search history caches
 */

document.addEventListener("DOMContentLoaded", () => {
    if (!window.Database) return;

    // Elements
    const queryInput = document.getElementById("search-query");
    const clearBtn = document.getElementById("search-clear");
    const suggestionsDropdown = document.getElementById("search-suggestions");
    const resultsGrid = document.getElementById("search-results-grid");
    const resultsLabel = document.getElementById("results-label");
    const emptyState = document.getElementById("no-results");
    const historyPanel = document.getElementById("history-tags-panel");
    const historyContainer = document.getElementById("history-tags");
    const clearHistoryBtn = document.getElementById("clear-search-history");

    let debounceTimer = null;

    // 1. Initialize Search View
    function initSearch() {
        renderSearchHistory();
        renderDefaultExplore();
        bindEvents();
    }

    function renderDefaultExplore() {
        // Render popular/trending items by default on page load
        const items = Database.getPopular().slice(0, 15);
        resultsLabel.textContent = "Recommended for You";
        renderCards(items);
    }

    function bindEvents() {
        // Query typing
        queryInput.addEventListener("input", (e) => {
            const query = e.target.value.trim();
            
            if (query.length > 0) {
                clearBtn.style.display = "block";
            } else {
                clearBtn.style.display = "none";
                suggestionsDropdown.style.display = "none";
            }

            // Debounce search
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                performSearch(query);
            }, 300);
        });

        // Enter key save search history
        queryInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                const query = queryInput.value.trim();
                if (query.length > 1) {
                    saveSearchHistory(query);
                    suggestionsDropdown.style.display = "none";
                }
            }
        });

        // Clear query trigger
        clearBtn.addEventListener("click", () => {
            queryInput.value = "";
            clearBtn.style.display = "none";
            suggestionsDropdown.style.display = "none";
            resultsGrid.innerHTML = "";
            emptyState.style.display = "none";
            renderDefaultExplore();
        });

        // Genre pill tag clicks
        document.querySelectorAll(".genre-tag").forEach(pill => {
            pill.addEventListener("click", () => {
                const genre = pill.textContent.trim();
                queryInput.value = genre;
                clearBtn.style.display = "block";
                performSearch(genre);
                saveSearchHistory(genre);
            });
        });

        // Clear search history
        if (clearHistoryBtn) {
            clearHistoryBtn.addEventListener("click", () => {
                localStorage.setItem("ott_search_history", JSON.stringify([]));
                renderSearchHistory();
            });
        }

        // Close dropdown when clicking elsewhere
        document.addEventListener("click", (e) => {
            if (e.target !== queryInput && e.target !== suggestionsDropdown) {
                suggestionsDropdown.style.display = "none";
            }
        });
    }

    function performSearch(query) {
        if (query.length === 0) {
            emptyState.style.display = "none";
            renderDefaultExplore();
            return;
        }

        const allItems = Database.getAll();
        const lowerQuery = query.toLowerCase();

        // Perform filter on multiple metadata fields
        const matches = allItems.filter(item => {
            return (
                item.title.toLowerCase().includes(lowerQuery) ||
                item.genre.some(g => g.toLowerCase().includes(lowerQuery)) ||
                item.director.toLowerCase().includes(lowerQuery) ||
                item.cast.some(c => c.toLowerCase().includes(lowerQuery)) ||
                item.type.toLowerCase().includes(lowerQuery) ||
                (item.language && item.language.toLowerCase().includes(lowerQuery)) ||
                String(item.releaseYear).includes(lowerQuery)
            );
        });

        // Update Label
        resultsLabel.textContent = `Search Results for "${query}" (${matches.length})`;

        // Render matching cards
        if (matches.length > 0) {
            emptyState.style.display = "none";
            resultsGrid.style.display = "grid";
            renderCards(matches);
            renderSuggestions(matches.slice(0, 5));
        } else {
            resultsGrid.style.display = "none";
            emptyState.style.display = "block";
            suggestionsDropdown.style.display = "none";
        }
    }

    // Render list of movie cards in search grid
    function renderCards(items) {
        resultsGrid.innerHTML = items.map(item => {
            const detailLink = item.type === "series" ? `series-details.html?id=${item.id}` : `movie-details.html?id=${item.id}`;
            const isInList = Database.isInWishlist(item.id);
            return `
                <div class="movie-card" data-id="${item.id}" onclick="window.location.href='${detailLink}'">
                    <img class="card-poster" src="${item.poster}" alt="${item.title}">
                    <div class="card-overlay">
                        <h3 class="card-title">${item.title}</h3>
                        <div class="card-meta-row">
                            <span class="card-rating"><i class="fas fa-star" style="font-size: 8px;"></i> ${item.rating}</span>
                            <span>${item.releaseYear}</span>
                        </div>
                        <div class="card-actions">
                            <a href="${detailLink}" class="card-play-btn" onclick="event.stopPropagation();"><i class="fas fa-play"></i></a>
                            <button class="card-wishlist-btn wishlist-toggle-btn ${isInList ? 'active' : ''}" data-id="${item.id}" onclick="event.stopPropagation();">
                                <i class="fas ${isInList ? 'fa-check' : 'fa-plus'}"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    // Live autocomplete suggestions list overlay
    function renderSuggestions(matches) {
        if (matches.length === 0 || queryInput.value.trim().length === 0) {
            suggestionsDropdown.style.display = "none";
            return;
        }

        suggestionsDropdown.innerHTML = matches.map(m => `
            <div class="suggestion-item" data-title="${m.title}">
                <i class="fas fa-search"></i>
                <span>${m.title} <strong style="color: var(--primary); font-size: 0.8rem; margin-left: 0.5rem; text-transform: uppercase;">${m.type}</strong></span>
            </div>
        `).join("");

        suggestionsDropdown.style.display = "block";

        // Bind suggestion clicks
        suggestionsDropdown.querySelectorAll(".suggestion-item").forEach(item => {
            item.addEventListener("click", () => {
                const title = item.dataset.title;
                queryInput.value = title;
                suggestionsDropdown.style.display = "none";
                performSearch(title);
                saveSearchHistory(title);
            });
        });
    }

    // Caching query strings inside history
    function getSearchHistory() {
        return JSON.parse(localStorage.getItem("ott_search_history") || "[]");
    }

    function saveSearchHistory(query) {
        let history = getSearchHistory();
        // Remove duplicates
        history = history.filter(h => h.toLowerCase() !== query.toLowerCase());
        history.unshift(query);
        // Cap history tags count
        if (history.length > 6) history.pop();
        localStorage.setItem("ott_search_history", JSON.stringify(history));
        renderSearchHistory();
    }

    function renderSearchHistory() {
        const history = getSearchHistory();
        if (history.length === 0) {
            historyPanel.style.display = "none";
            return;
        }

        historyPanel.style.display = "block";
        historyContainer.innerHTML = history.map(h => `
            <span class="tag-pill history-pill">${h}</span>
        `).join("");

        // Bind clicks to history pills
        historyContainer.querySelectorAll(".history-pill").forEach(pill => {
            pill.addEventListener("click", () => {
                const searchVal = pill.textContent.trim();
                queryInput.value = searchVal;
                clearBtn.style.display = "block";
                performSearch(searchVal);
            });
        });
    }

    // Run
    initSearch();
});
