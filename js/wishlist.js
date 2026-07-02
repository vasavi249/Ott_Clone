/**
 * Wishlist.js - Handles global click bindings and icon sync for wishlist (My List) operations
 */

document.addEventListener("DOMContentLoaded", () => {
    // Global delegation for wishlist buttons
    document.addEventListener("click", (e) => {
        const wishlistBtn = e.target.closest(".wishlist-toggle-btn");
        if (wishlistBtn) {
            e.stopPropagation();
            e.preventDefault();

            if (!window.Database) return;

            const mediaId = wishlistBtn.dataset.id;

            if (!mediaId) return;

            const added = Database.toggleWishlist(mediaId);
            updateWishlistButtonState(wishlistBtn, added);
        }
    });

    // Synchronize states of multiple buttons for the same media item across different sections
    window.addEventListener("wishlistUpdated", (e) => {
        const { mediaId, added } = e.detail;
        const matchingButtons = document.querySelectorAll(`.wishlist-toggle-btn[data-id="${mediaId}"]`);
        matchingButtons.forEach(btn => {
            updateWishlistButtonState(btn, added);
        });
    });

    // Helper to update button class & content visually
    function updateWishlistButtonState(button, isAdded) {
        if (isAdded) {
            button.classList.add("active");
            // If it's a card icon
            const icon = button.querySelector("i");
            if (icon) {
                icon.className = "fas fa-check";
            }
            // If it has label text (e.g. details page)
            const textSpan = button.querySelector(".wishlist-text");
            if (textSpan) {
                textSpan.textContent = "Added to List";
            }
        } else {
            button.classList.remove("active");
            const icon = button.querySelector("i");
            if (icon) {
                icon.className = "fas fa-plus";
            }
            const textSpan = button.querySelector(".wishlist-text");
            if (textSpan) {
                textSpan.textContent = "My List";
            }
        }
    }
});
