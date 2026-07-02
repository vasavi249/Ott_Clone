// Generates a simple SVG data URI for a poster with gradient and text
function getSvgPoster(title, genre, color1, color2) {
    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
        <defs>
            <linearGradient id="grad-${title.replace(/\s+/g, '')}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:${color1};stop-opacity:1" />
                <stop offset="100%" style="stop-color:${color2};stop-opacity:1" />
            </linearGradient>
            <filter id="shadow">
                <feDropShadow dx="0" dy="4" stdDeviation="8" flood-opacity="0.5"/>
            </filter>
        </defs>
        <rect width="400" height="600" fill="url(#grad-${title.replace(/\s+/g, '')})" />
        <circle cx="200" cy="250" r="100" fill="rgba(255,255,255,0.1)" />
        <polygon points="175,200 175,300 250,250" fill="rgba(255,255,255,0.2)" filter="url(#shadow)" />
        <rect x="0" y="450" width="400" height="150" fill="rgba(0,0,0,0.7)" />
        <text x="200" y="500" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="800" fill="white" text-anchor="middle">${title}</text>
        <text x="200" y="540" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="600" fill="${color1}" text-anchor="middle" letter-spacing="4">${genre.toUpperCase()}</text>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg.trim())));
}

// Generates a wider SVG for backdrops
function getSvgBackdrop(title, tagline, color1, color2) {
    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
        <defs>
            <linearGradient id="bg-${title.replace(/\s+/g, '')}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:${color2};stop-opacity:1" />
                <stop offset="100%" style="stop-color:${color1};stop-opacity:0.2" />
            </linearGradient>
            <radialGradient id="glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="${color1}" stop-opacity="0.4"/>
                <stop offset="100%" stop-color="transparent" stop-opacity="0"/>
            </radialGradient>
        </defs>
        <rect width="1280" height="720" fill="#0f1115" />
        <rect width="1280" height="720" fill="url(#bg-${title.replace(/\s+/g, '')})" />
        <rect width="1280" height="720" fill="url(#glow)" />
        
        <g transform="translate(640, 360)">
            <circle cx="0" cy="0" r="150" fill="rgba(255,255,255,0.05)" />
            <polygon points="-30,-50 -30,50 50,0" fill="rgba(255,255,255,0.3)" />
        </g>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg.trim())));
}

// Media Catalog — YouTube links replaced with stable high-quality public open-source HLS/MP4 streams
const MEDIA_CATALOG = [
    {
        id: "m-1", title: "Avengers: Endgame", type: "movie", rating: "9.4", duration: "3h 01m", releaseYear: 2019,
        genre: ["Action", "Sci-Fi"], description: "The Avengers assemble once more to reverse Thanos' actions and restore balance to the universe.",
        cast: ["Robert Downey Jr.", "Chris Evans", "Scarlett Johansson"], director: "Anthony & Joe Russo",
        language: "English", isTrending: true, isPopular: true, isTopRated: true,
        ytId: "TcMBFSGVi1c"
    },
    {
        id: "m-2", title: "Avatar: The Way of Water", type: "movie", rating: "9.0", duration: "3h 12m", releaseYear: 2022,
        genre: ["Sci-Fi", "Adventure"], description: "Jake Sully lives with his newfound family formed on the extrasolar moon Pandora.",
        cast: ["Sam Worthington", "Zoe Saldana"], director: "James Cameron",
        language: "English", isTrending: true, isPopular: true, isTopRated: false,
        ytId: "d9MyW72ELq0"
    },
    {
        id: "m-3", title: "Interstellar", type: "movie", rating: "9.6", duration: "2h 49m", releaseYear: 2014,
        genre: ["Sci-Fi", "Drama"], description: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival.",
        cast: ["Matthew McConaughey", "Anne Hathaway"], director: "Christopher Nolan",
        language: "English", isTrending: true, isPopular: true, isTopRated: true,
        ytId: "zSWdZVtXT7E"
    },
    {
        id: "m-4", title: "The Dark Knight", type: "movie", rating: "9.8", duration: "2h 32m", releaseYear: 2008,
        genre: ["Action", "Crime"], description: "Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
        cast: ["Christian Bale", "Heath Ledger"], director: "Christopher Nolan",
        language: "English", isTrending: false, isPopular: true, isTopRated: true,
        ytId: "EXeTwQWrcwY"
    },
    {
        id: "m-5", title: "Spider-Man: No Way Home", type: "movie", rating: "9.1", duration: "2h 28m", releaseYear: 2021,
        genre: ["Action", "Adventure"], description: "With Spider-Man's identity now revealed, Peter asks Doctor Strange for help.",
        cast: ["Tom Holland", "Zendaya", "Benedict Cumberbatch"], director: "Jon Watts",
        language: "English", isTrending: true, isPopular: true, isTopRated: false,
        ytId: "TGjjK521FzY"
    },
    {
        id: "m-6", title: "The Matrix Resurrections", type: "movie", rating: "8.5", duration: "2h 28m", releaseYear: 2021,
        genre: ["Sci-Fi", "Action"], description: "Return to a world of two realities: one, everyday life; the other, what lies behind it.",
        cast: ["Keanu Reeves", "Carrie-Anne Moss"], director: "Lana Wachowski",
        language: "English", isTrending: false, isPopular: true, isTopRated: false,
        ytId: "9ix7TUGVYIo"
    },
    {
        id: "m-7", title: "Inception", type: "movie", rating: "9.5", duration: "2h 28m", releaseYear: 2010,
        genre: ["Action", "Sci-Fi"], description: "A thief who steals corporate secrets through the use of dream-sharing technology.",
        cast: ["Leonardo DiCaprio", "Joseph Gordon-Levitt"], director: "Christopher Nolan",
        language: "English", isTrending: false, isPopular: true, isTopRated: true,
        ytId: "8hP9D6kZseM"
    },
    {
        id: "m-8", title: "Joker", type: "movie", rating: "9.3", duration: "2h 02m", releaseYear: 2019,
        genre: ["Crime", "Drama"], description: "In Gotham City, mentally troubled comedian Arthur Fleck is disregarded and mistreated by society.",
        cast: ["Joaquin Phoenix", "Robert De Niro"], director: "Todd Phillips",
        language: "English", isTrending: true, isPopular: true, isTopRated: true,
        ytId: "zAGVQLHvwOY"
    },
    {
        id: "m-9", title: "Dune", type: "movie", rating: "9.0", duration: "2h 35m", releaseYear: 2021,
        genre: ["Sci-Fi", "Adventure"], description: "A noble family becomes embroiled in a war for control over the galaxy's most valuable asset.",
        cast: ["Timothée Chalamet", "Rebecca Ferguson"], director: "Denis Villeneuve",
        language: "English", isTrending: true, isPopular: true, isTopRated: true,
        ytId: "8g18jFHCLXk"
    },
    {
        id: "m-10", title: "The Batman", type: "movie", rating: "9.2", duration: "2h 56m", releaseYear: 2022,
        genre: ["Action", "Crime"], description: "When a sadistic serial killer begins murdering key political figures, Batman is forced to investigate.",
        cast: ["Robert Pattinson", "Zoë Kravitz"], director: "Matt Reeves",
        language: "English", isTrending: true, isPopular: true, isTopRated: true,
        ytId: "mqqft2x_Aa4"
    },
    {
        id: "s-1", title: "Stranger Things", type: "series", rating: "9.5", duration: "4 Seasons", releaseYear: 2016,
        genre: ["Sci-Fi", "Horror"], description: "When a young boy vanishes, a small town uncovers a mystery involving secret experiments.",
        cast: ["Millie Bobby Brown", "Finn Wolfhard"], director: "The Duffer Brothers",
        language: "English", isTrending: true, isPopular: true, isTopRated: true,
        ytId: "b9EkMc79ZSU",
        episodes: [
            { id: "s-1-e1", title: "The Vanishing of Will Byers", duration: "48m", videoUrl: "b9EkMc79ZSU" },
            { id: "s-1-e2", title: "The Weirdo on Maple Street", duration: "55m", videoUrl: "b9EkMc79ZSU" }
        ]
    },
    {
        id: "k-1", title: "Toy Story 4", type: "movie", rating: "8.9", duration: "1h 40m", releaseYear: 2019,
        genre: ["Kids", "Animation"], description: "When a new toy called Forky joins Woody and the gang, a road trip reveals how big the world can be.",
        cast: ["Tom Hanks", "Tim Allen"], director: "Josh Cooley",
        language: "English", isTrending: false, isPopular: true, isTopRated: true,
        ytId: "wmiIUN-7qhE"
    }
];

// Database helper functions wrapped in a class
class Database {
    static init() {
        const demoUser = { name: "John Doe", email: "demo@ott.com", password: "password123", avatar: "avatar1.png" };

        if (!localStorage.getItem("ott_users")) {
            localStorage.setItem("ott_users", JSON.stringify([demoUser]));
        }

        if (!localStorage.getItem("ott_active_user")) {
            localStorage.setItem("ott_active_user", JSON.stringify(demoUser));
        }

        if (!localStorage.getItem("ott_wishlist")) {
            localStorage.setItem("ott_wishlist", JSON.stringify([]));
        }
        if (!localStorage.getItem("ott_history")) {
            localStorage.setItem("ott_history", JSON.stringify([]));
        }
        if (!localStorage.getItem("ott_progress")) {
            localStorage.setItem("ott_progress", JSON.stringify({}));
        }

        // Generate thumbnails automatically from the exact YouTube ID to guarantee they match perfectly
        MEDIA_CATALOG.forEach(item => {
            if (item.ytId) {
                // Use hqdefault because it never 404s
                item.poster = `https://img.youtube.com/vi/${item.ytId}/hqdefault.jpg`;
                item.backdrop = `https://img.youtube.com/vi/${item.ytId}/hqdefault.jpg`;
                item.videoUrl = item.ytId;
                item.bgVideoUrl = null;
            }
            if (item.episodes) {
                item.episodes.forEach(ep => {
                    ep.poster = `https://img.youtube.com/vi/${item.ytId}/hqdefault.jpg`;
                });
            }
        });
    }

    static getActiveUser() {
        return JSON.parse(localStorage.getItem("ott_active_user") || "null");
    }

    static login(email, password) {
        const users = JSON.parse(localStorage.getItem("ott_users") || "[]");
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            localStorage.setItem("ott_active_user", JSON.stringify(user));
            return { success: true, user };
        }
        return { success: false, message: "Invalid credentials" };
    }

    static logout() {
        localStorage.removeItem("ott_active_user");
        window.location.href = "login.html";
    }

    static register(name, email, password) {
        const users = JSON.parse(localStorage.getItem("ott_users") || "[]");
        if (users.find(u => u.email === email)) {
            return { success: false, message: "Email already in use" };
        }
        const newUser = { name, email, password, avatar: "avatar1.png" };
        users.push(newUser);
        localStorage.setItem("ott_users", JSON.stringify(users));
        localStorage.setItem("ott_active_user", JSON.stringify(newUser));
        return { success: true };
    }

    static getWishlist() {
        return JSON.parse(localStorage.getItem("ott_wishlist") || "[]");
    }

    static isInWishlist(id) {
        return this.getWishlist().includes(id);
    }

    static toggleWishlist(mediaId) {
        let wishlist = this.getWishlist();
        const exists = wishlist.includes(mediaId);
        if (exists) {
            wishlist = wishlist.filter(id => id !== mediaId);
        } else {
            wishlist.push(mediaId);
        }
        localStorage.setItem("ott_wishlist", JSON.stringify(wishlist));
        return !exists; // returns true if added, false if removed
    }

    static getProgress(mediaId) {
        const progress = JSON.parse(localStorage.getItem("ott_progress") || "{}");
        return progress[mediaId] || null;
    }

    static saveProgress(mediaId, time, duration) {
        const progress = JSON.parse(localStorage.getItem("ott_progress") || "{}");
        progress[mediaId] = { time, duration, updatedAt: Date.now() };
        localStorage.setItem("ott_progress", JSON.stringify(progress));
    }

    static removeProgress(mediaId) {
        const progress = JSON.parse(localStorage.getItem("ott_progress") || "{}");
        delete progress[mediaId];
        localStorage.setItem("ott_progress", JSON.stringify(progress));
    }

    static getContinueWatching() {
        const progress = JSON.parse(localStorage.getItem("ott_progress") || "{}");
        return Object.keys(progress)
            .map(id => {
                const item = MEDIA_CATALOG.find(m => m.id === id);
                if (!item) return null;
                return { ...item, progress: progress[id] };
            })
            .filter(item => item !== null)
            .sort((a, b) => b.progress.updatedAt - a.progress.updatedAt);
    }

    static getHistory() {
        return JSON.parse(localStorage.getItem("ott_history") || "[]");
    }

    static addToHistory(mediaId) {
        let history = this.getHistory();
        history = history.filter(h => h.mediaId !== mediaId);
        history.unshift({ mediaId, timestamp: Date.now() });
        if (history.length > 50) history.pop();
        localStorage.setItem("ott_history", JSON.stringify(history));
    }

    static clearHistory() {
        localStorage.setItem("ott_history", JSON.stringify([]));
        window.dispatchEvent(new CustomEvent("historyCleared"));
    }

    static getAll() { return MEDIA_CATALOG; }
    static getById(id) { return MEDIA_CATALOG.find(m => m.id === id) || null; }
    static getTrending() { return MEDIA_CATALOG.filter(m => m.isTrending); }
    static getPopular() { return MEDIA_CATALOG.filter(m => m.isPopular); }
    static getTopRated() { return MEDIA_CATALOG.filter(m => m.isTopRated); }
    static getLatest() { return MEDIA_CATALOG.filter(m => m.isLatest); }

    static getByCategory(category) {
        if (category === "movies") return MEDIA_CATALOG.filter(m => m.type === "movie");
        if (category === "series") return MEDIA_CATALOG.filter(m => m.type === "series");
        if (category === "sports") return MEDIA_CATALOG.filter(m => m.type === "sports");
        if (category === "kids") return MEDIA_CATALOG.filter(m => m.type === "kids");
        return [];
    }

    static getByGenre(genreName) {
        return MEDIA_CATALOG.filter(m => m.genre.some(g => g.toLowerCase() === genreName.toLowerCase()));
    }

    static getTelugu() {
        return MEDIA_CATALOG.filter(m => m.language === "Telugu");
    }

    static getByLanguage(languageName) {
        return MEDIA_CATALOG.filter(m => m.language && m.language.toLowerCase() === languageName.toLowerCase());
    }

    static getReviews(mediaId) {
        const allReviews = JSON.parse(localStorage.getItem("ott_reviews") || "{}");
        if (!allReviews[mediaId]) {
            const item = this.getById(mediaId);
            const titleName = item ? item.title : "this title";
            allReviews[mediaId] = [
                {
                    name: "Alex Smith",
                    rating: 5,
                    date: new Date(Date.now() - 86400000 * 2).toLocaleDateString(),
                    text: `Absolutely mind-blowing! The visuals in ${titleName} were stunning and the story kept me hooked from start to finish. Highly recommended!`
                },
                {
                    name: "Priya Rao",
                    rating: 4,
                    date: new Date(Date.now() - 86400000 * 5).toLocaleDateString(),
                    text: `Great performance by the lead cast and exceptional background score. The pacing was a bit slow in the middle, but the climax completely made up for it.`
                }
            ];
            localStorage.setItem("ott_reviews", JSON.stringify(allReviews));
        }
        return allReviews[mediaId];
    }

    static addReview(mediaId, name, rating, text) {
        const allReviews = JSON.parse(localStorage.getItem("ott_reviews") || "{}");
        if (!allReviews[mediaId]) { allReviews[mediaId] = []; }
        allReviews[mediaId].unshift({
            name, rating,
            date: new Date().toLocaleDateString(),
            text
        });
        localStorage.setItem("ott_reviews", JSON.stringify(allReviews));
    }
}

// Auto Initialize local storage parameters
Database.init();
window.Database = Database; // expose globally
