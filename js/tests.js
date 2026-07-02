/**
 * Tests.js - Automated Browser Console Test Assertions for OTT Clone Client API
 */

window.runTestsSuite = function() {
    console.log("%c--- OTT CLONE TEST SUITE ---", "color: #8a2be2; font-weight: bold; font-size: 1.2rem;");
    
    if (!window.Database) {
        console.error("FAIL: Database object not loaded globally. Ensure storage.js is executed.");
        return {
            success: false,
            passCount: 0,
            failCount: 1,
            results: [{ name: "Database Initialization", passed: false, message: "Database object not loaded globally." }]
        };
    }

    let passCount = 0;
    let failCount = 0;
    const resultsList = [];

    function assert(condition, testName, message) {
        if (condition) {
            passCount++;
            console.log(`%c[PASS] ${testName}: ${message}`, "color: #22c55e;");
            resultsList.push({ name: testName, passed: true, message: message });
        } else {
            failCount++;
            console.error(`[FAIL] ${testName}: ${message}`);
            resultsList.push({ name: testName, passed: false, message: message });
        }
    }

    try {
        // Test 1: Seed catalog items count
        const catalog = Database.getAll();
        assert(catalog && catalog.length >= 30, "Media Catalog Count", `Media Catalog has loaded at least 30 items (Found: ${catalog.length})`);

        // Test 1b: Telugu films count
        const teluguFilms = Database.getTelugu();
        assert(teluguFilms && teluguFilms.length >= 10, "Telugu Catalog Count", `Telugu Blockbusters catalog category has at least 10 items loaded (Found: ${teluguFilms.length})`);

        // Test 2: Pre-seeded users database
        const defaultUsers = JSON.parse(localStorage.getItem("ott_users") || "[]");
        assert(defaultUsers.length > 0, "Pre-seeded Users", `Users Database has pre-seeded items (Found: ${defaultUsers.length})`);

        // Test 3: Log in action with bad credentials
        const badLogin = Database.login("non-existent@domain.com", "fakePassword");
        assert(!badLogin.success, "Authentication Rejection", "Database.login rejects incorrect email or password combination");

        // Test 4: Log in action with pre-seeded credentials
        const goodLogin = Database.login("demo@ott.com", "password123");
        assert(goodLogin.success && goodLogin.user.name === "John Doe", "Authentication Acceptance", "Database.login authenticates demo credentials successfully");

        // Test 5: Wishlist Toggles
        const testId = "m-1";
        const wasInList = Database.isInWishlist(testId);
        
        const toggledAdd = Database.toggleWishlist(testId);
        assert(toggledAdd !== wasInList, "Wishlist Toggle Behavior", "Database.toggleWishlist changes media save states");
        assert(Database.isInWishlist(testId) === toggledAdd, "Wishlist State Verification", "Database.isInWishlist reflects current updated toggle state");

        // Reset wishlist item
        Database.toggleWishlist(testId);

        // Test 6: Watch Progress Recovery
        const testProgressId = "m-2";
        Database.saveProgress(testProgressId, 45, 120);
        const progressObj = Database.getProgress(testProgressId);
        assert(progressObj && progressObj.time === 45 && progressObj.duration === 120, "Progress Tracking Save", "Database.saveProgress logs watched progress and retrieves matching parameters");
        
        // Cleanup test progress
        Database.removeProgress(testProgressId);
        assert(Database.getProgress(testProgressId) === null, "Progress Tracking Cleanup", "Database.removeProgress deletes items from storage database dictionary");

        // Test 7: History list caching
        const historyBefore = Database.getHistory().length;
        Database.addToHistory("m-3");
        const historyAfter = Database.getHistory().length;
        assert(historyAfter > 0, "Watch History Logging", "Database.addToHistory logs watched movies into timeline history");

        // Report
        console.log(`%c----------------------------\nTests Run Complete: ${passCount + failCount} | Passes: ${passCount} | Fails: ${failCount}`, 
            failCount === 0 ? "color: #22c55e; font-weight: bold;" : "color: #ef4444; font-weight: bold;");

    } catch (e) {
        console.error("CRITICAL ERROR DURING TEST EXECUTION:", e);
        resultsList.push({ name: "Critical Exception", passed: false, message: e.message });
        failCount++;
    }

    const summary = {
        success: failCount === 0,
        passCount: passCount,
        failCount: failCount,
        results: resultsList
    };

    window.testResults = summary;
    
    // Dispatch a custom event to notify components/widget if listening
    window.dispatchEvent(new CustomEvent("testsComplete", { detail: summary }));

    return summary;
};

// Run automatically on load
(function autoRun() {
    // Wait a brief tick to ensure DOM / Databases are ready
    if (document.readyState === "complete" || document.readyState === "interactive") {
        window.runTestsSuite();
    } else {
        window.addEventListener("DOMContentLoaded", () => window.runTestsSuite());
    }
})();
