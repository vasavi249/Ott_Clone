/**
 * Navigation.js - Controls sticky header actions, user dropdown states, and hamburger menu drawers
 */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Sticky Header scroll styling
    const header = document.querySelector("header");
    if (header) {
        window.addEventListener("scroll", () => {
            if (window.scrollY > 50) {
                header.classList.add("scrolled");
            } else {
                header.classList.remove("scrolled");
            }
        });
        // Initial state check
        if (window.scrollY > 50) {
            header.classList.add("scrolled");
        }
    }

    // 2. Navigation Active State Highlight
    const currentPath = window.location.pathname;
    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => {
        const link = item.querySelector("a");
        if (link) {
            const href = link.getAttribute("href");
            // Perform basic matching
            if (currentPath.includes(href) && href !== "#") {
                item.classList.add("active");
            } else if (href === "index.html" && (currentPath.endsWith("/") || currentPath.endsWith("/index.html"))) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
        }
    });

    // 3. Hamburger Menu Toggle
    const hamburger = document.querySelector(".hamburger");
    const navMenu = document.querySelector(".nav-menu");
    if (hamburger && navMenu) {
        hamburger.addEventListener("click", (e) => {
            e.stopPropagation();
            hamburger.classList.toggle("active");
            navMenu.classList.toggle("active");
        });
        
        // Close menu on navigation click
        document.querySelectorAll(".nav-link").forEach(link => {
            link.addEventListener("click", () => {
                hamburger.classList.remove("active");
                navMenu.classList.remove("active");
            });
        });
    }

    // 4. Load Active Profile in Navbar
    const navActions = document.querySelector(".nav-actions");
    if (navActions && window.Database) {
        const activeUser = Database.getActiveUser();
        
        if (activeUser) {
            // Render profile image and dropdown
            const profileContainer = document.createElement("div");
            profileContainer.className = "profile-dropdown-trigger";
            
            // Custom generic SVG avatar based on avatar file index or name
            const avatarSvg = `
            <svg class="user-avatar" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="50" fill="#8a2be2" />
                <text x="50" y="65" font-family="'Outfit', sans-serif" font-size="42" font-weight="800" fill="#fff" text-anchor="middle">
                    ${activeUser.name.charAt(0).toUpperCase()}
                </text>
            </svg>`;
            
            profileContainer.innerHTML = `
                <div class="avatar-wrapper">
                    ${avatarSvg}
                </div>
                <div class="dropdown-menu">
                    <div class="dropdown-header">
                        <div class="dropdown-user-name">${activeUser.name}</div>
                        <div class="dropdown-user-email">${activeUser.email}</div>
                    </div>
                    <ul class="dropdown-links">
                        <li class="dropdown-link"><a href="profile.html"><i class="fas fa-user-circle"></i> Profile Setting</a></li>
                        <li class="dropdown-link"><a href="my-list.html"><i class="fas fa-heart"></i> My List</a></li>
                        <li class="dropdown-link logout"><button id="btn-navbar-logout"><i class="fas fa-sign-out-alt"></i> Sign Out</button></li>
                    </ul>
                </div>
            `;
            
            navActions.appendChild(profileContainer);

            // Bind toggle events to dropdown
            const trigger = profileContainer.querySelector(".avatar-wrapper");
            const dropdown = profileContainer.querySelector(".dropdown-menu");
            
            trigger.addEventListener("click", (e) => {
                e.stopPropagation();
                dropdown.classList.toggle("active");
            });

            // Bind sign out click
            const logoutBtn = profileContainer.querySelector("#btn-navbar-logout");
            if (logoutBtn) {
                logoutBtn.addEventListener("click", (e) => {
                    e.preventDefault();
                    Database.logout();
                });
            }
        } else {
            // Render Login link button
            const loginLink = document.createElement("a");
            loginLink.href = "login.html";
            loginLink.className = "btn btn-primary";
            loginLink.style.padding = "0.45rem 1.25rem";
            loginLink.style.fontSize = "0.85rem";
            loginLink.textContent = "Sign In";
            navActions.appendChild(loginLink);
        }
    }

    // 5. Global Document clicks close menus
    document.addEventListener("click", () => {
        const dropdown = document.querySelector(".dropdown-menu");
        if (dropdown) dropdown.classList.remove("active");
        
        if (hamburger && navMenu) {
            hamburger.classList.remove("active");
            navMenu.classList.remove("active");
        }
    });
});
