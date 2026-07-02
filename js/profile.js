/**
 * Profile.js - Manages user details forms, avatar selectors, watch history updates, and continue rows population
 */

document.addEventListener("DOMContentLoaded", () => {
    if (!window.Database) return;
    Database.init(); // ensures demo session is active

    const activeUser = Database.getActiveUser();
    if (!activeUser) return; // shouldn't happen after init, but guard anyway


    // Elements
    const avatarDisplay = document.getElementById("user-avatar-display");
    const nameDisplay = document.getElementById("user-display-name");
    const emailDisplay = document.getElementById("user-display-email");
    const avatarPicker = document.getElementById("avatar-picker");
    const nameInput = document.getElementById("settings-name");
    const emailInput = document.getElementById("settings-email");
    const settingsForm = document.getElementById("settings-form");
    const historyRows = document.getElementById("history-rows");
    const clearHistoryBtn = document.getElementById("btn-history-clear");
    const continueContainer = document.getElementById("profile-continue-rows");

    const avatarColors = ["#8a2be2", "#E50914", "#0055ff", "#22c55e"];
    let selectedColor = activeUser.avatarColor || avatarColors[0];

    // Custom Premium Overlay Dialog Helpers
    const modalOverlay = document.getElementById("custom-modal-overlay");
    const confirmBox = document.getElementById("custom-confirm-box");
    const confirmMsg = document.getElementById("custom-confirm-message");
    const confirmCancelBtn = document.getElementById("modal-confirm-cancel");
    const confirmAcceptBtn = document.getElementById("modal-confirm-accept");
    
    const alertBox = document.getElementById("custom-alert-box");
    const alertMsg = document.getElementById("custom-alert-message");
    const alertOkBtn = document.getElementById("modal-alert-ok");

    function showCustomAlert(message, callback) {
        if (!modalOverlay || !alertBox) {
            alert(message);
            if (callback) callback();
            return;
        }
        alertMsg.textContent = message;
        confirmBox.style.display = "none";
        alertBox.style.display = "block";
        modalOverlay.classList.add("active");

        const handleOk = () => {
            modalOverlay.classList.remove("active");
            alertBox.style.display = "none";
            alertOkBtn.removeEventListener("click", handleOk);
            if (callback) callback();
        };
        alertOkBtn.addEventListener("click", handleOk);
    }

    function showCustomConfirm(message, onAccept, onCancel) {
        if (!modalOverlay || !confirmBox) {
            const res = confirm(message);
            if (res && onAccept) onAccept();
            else if (!res && onCancel) onCancel();
            return;
        }
        confirmMsg.textContent = message;
        alertBox.style.display = "none";
        confirmBox.style.display = "block";
        modalOverlay.classList.add("active");

        const cleanup = () => {
            modalOverlay.classList.remove("active");
            confirmBox.style.display = "none";
            confirmAcceptBtn.removeEventListener("click", handleAccept);
            confirmCancelBtn.removeEventListener("click", handleCancel);
        };

        const handleAccept = () => {
            cleanup();
            if (onAccept) onAccept();
        };

        const handleCancel = () => {
            cleanup();
            if (onCancel) onCancel();
        };

        confirmAcceptBtn.addEventListener("click", handleAccept);
        confirmCancelBtn.addEventListener("click", handleCancel);
    }

    // Initialize page details
    function initProfile() {
        // Name and email headers
        nameDisplay.textContent = activeUser.name;
        emailDisplay.textContent = activeUser.email;
        
        // Form inputs
        nameInput.value = activeUser.name;
        emailInput.value = activeUser.email;

        // Render main header avatar
        renderHeaderAvatar();

        // Render avatar options grid picker
        renderAvatarPicker();

        // Render History Table
        renderHistory();

        // Render Continue watching
        renderContinueStreaming();
    }

    function renderHeaderAvatar() {
        avatarDisplay.innerHTML = `
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="50" fill="${selectedColor}" />
                <text x="50" y="65" font-family="'Outfit', sans-serif" font-size="42" font-weight="800" fill="#fff" text-anchor="middle">
                    ${activeUser.name.charAt(0).toUpperCase()}
                </text>
            </svg>
        `;
    }

    function renderAvatarPicker() {
        avatarPicker.innerHTML = avatarColors.map(color => {
            const isSelected = color === selectedColor;
            return `
                <div class="avatar-option ${isSelected ? 'selected' : ''}" data-color="${color}">
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="50" cy="50" r="50" fill="${color}" />
                        <text x="50" y="65" font-family="'Outfit', sans-serif" font-size="42" font-weight="800" fill="#fff" text-anchor="middle">
                            ${activeUser.name.charAt(0).toUpperCase()}
                        </text>
                    </svg>
                </div>
            `;
        }).join("");

        // Bind picker clicks
        const options = avatarPicker.querySelectorAll(".avatar-option");
        options.forEach(opt => {
            opt.addEventListener("click", () => {
                options.forEach(o => o.classList.remove("selected"));
                opt.classList.add("selected");
                
                selectedColor = opt.dataset.color;
                
                // Update profile display immediately
                renderHeaderAvatar();
            });
        });
    }

    // Save Settings Event
    if (settingsForm) {
        settingsForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const newName = nameInput.value.trim();

            if (newName.length < 2) {
                showCustomAlert("Please enter a valid name.");
                return;
            }

            // Save details to database
            activeUser.name = newName;
            activeUser.avatarColor = selectedColor;

            // Sync with local users database list
            const usersList = JSON.parse(localStorage.getItem("ott_users") || "[]");
            const index = usersList.findIndex(u => u.email.toLowerCase() === activeUser.email.toLowerCase());
            if (index !== -1) {
                usersList[index].name = newName;
                usersList[index].avatarColor = selectedColor;
                localStorage.setItem("ott_users", JSON.stringify(usersList));
            }

            localStorage.setItem("ott_active_user", JSON.stringify(activeUser));
            
            // Re-render UI elements
            nameDisplay.textContent = newName;
            
            // Force redrawing of text characters inside pickers
            renderAvatarPicker();

            showCustomAlert("Settings updated successfully!", () => {
                window.location.reload();
            });
        });
    }

    // Load History list records
    function renderHistory() {
        if (!historyRows) return;
        const historyList = Database.getHistory();
        
        if (historyList.length === 0) {
            historyRows.innerHTML = `
                <tr>
                    <td colspan="4">
                        <div class="empty-history-text">
                            <i class="fas fa-history"></i>
                            No history records found. Start watching content to log details!
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        historyRows.innerHTML = historyList.map(h => {
            const item = Database.getById(h.mediaId);
            if (!item) return "";
            
            const detailUrl = item.type === "series" ? "series-details.html" : "movie-details.html";
            const dateStr = new Date(h.timestamp).toLocaleDateString(undefined, {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            // Fetch progress percentage if available
            const progress = Database.getProgress(h.mediaId);
            let progressLabel = "Started";
            if (progress) {
                const percent = Math.round((progress.time / progress.duration) * 100);
                progressLabel = percent >= 95 ? "Completed" : `Watched ${percent}%`;
            }

            return `
                <tr>
                    <td>
                        <a href="${detailUrl}?id=${item.id}" class="history-item-meta">
                            <img class="history-poster-mini" src="${item.poster}" alt="${item.title}">
                            <div>
                                <div class="history-item-title">${item.title}</div>
                                <div class="history-item-genre">${item.genre.join(", ")}</div>
                            </div>
                        </a>
                    </td>
                    <td><span class="hero-badge" style="text-transform: capitalize;">${item.type}</span></td>
                    <td style="color: var(--text-muted); font-size: 0.9rem;">${dateStr}</td>
                    <td style="font-weight: 600; font-size: 0.9rem; color: ${progressLabel === "Completed" ? '#22c55e' : 'var(--accent)'};">${progressLabel}</td>
                </tr>
            `;
        }).join("");
    }

    // Clear History handler
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener("click", () => {
            showCustomConfirm("Are you sure you want to clear your entire watch history?", () => {
                Database.clearHistory();
                renderHistory();
            });
        });
    }

    // Render continue streaming cards
    function renderContinueStreaming() {
        if (!continueContainer) return;
        
        const continueItems = Database.getContinueWatching();
        if (continueItems.length === 0) {
            continueContainer.innerHTML = `
                <div class="empty-history-text" style="width: 100%; border: 1px dashed var(--glass-border); border-radius: var(--border-radius-md);">
                    <i class="fas fa-play-circle"></i>
                    No items in progress.
                </div>
            `;
            return;
        }

        continueContainer.innerHTML = continueItems.map(item => {
            const detailLink = item.type === "series" ? `series-details.html?id=${item.id}` : `movie-details.html?id=${item.id}`;
            const percentage = (item.progress.time / item.progress.duration) * 100;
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
                        </div>
                    </div>
                    <div class="card-progress-container">
                        <div class="card-progress-bar" style="width: ${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join("");
    }

    // Boot
    initProfile();
});
