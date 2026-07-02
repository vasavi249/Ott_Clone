/**
 * player.js — OTT Platform Premium HTML5 Video Player
 * Supports: MP4, HLS (.m3u8) adaptive streaming, PiP, Fullscreen, Quality Switching, Subtitles, Resume, Keyboard Shortcuts, Local File Auto-Mapping
 */

class CustomPlayer {
    constructor(modalSelector, videoSelector, titleSelector) {
        this.modal        = document.querySelector(modalSelector);
        this.video        = document.querySelector(videoSelector);
        this.titleElement = document.querySelector(titleSelector);

        if (!this.modal || !this.video) return;

        this.mediaId          = "";
        this.mediaTitle       = "";
        this.episodes         = [];
        this.activeEpisodeIdx = 0;
        this.videoSources     = [];
        this.hlsInstance      = null;
        this.subtitlesEnabled = true;
        this.progressInterval = null;
        this._nudgeTimer      = null;
        this._hideTimer       = null;

        // Demo subtitle cues
        this.cues = [
            { start: 5,   end: 12,  text: "[ Cinematic score plays ]" },
            { start: 25,  end: 33,  text: "In a world where every second counts…" },
            { start: 50,  end: 58,  text: "One decision changes everything." },
            { start: 75,  end: 83,  text: "[ Action music intensifies ]" },
            { start: 100, end: 108, text: "Are you ready to face the truth?" },
            { start: 130, end: 138, text: "This is the story that was never told." },
            { start: 160, end: 168, text: "[ Dramatic silence ]" },
            { start: 200, end: 208, text: "Heroes are not born. They are forged." },
            { start: 240, end: 248, text: "[ Wind and drums in the distance ]" },
            { start: 280, end: 288, text: "The battle has only just begun." },
        ];

        this.injectDynamicOverlays();
        this.initControls();
        this.bindShortcuts();
    }

    // ══════════════════════════════════════════════════════════════
    //  INJECT DYNAMIC OVERLAYS (subtitle, nudge, error, autonext)
    // ══════════════════════════════════════════════════════════════
    injectDynamicOverlays() {
        const container = this.modal.querySelector(".player-container");
        if (!container) return;

        if (!container.querySelector("#player-youtube")) {
            container.insertAdjacentHTML("afterbegin", `<div id="player-youtube" style="display:none; width:100%; height:100%; position:absolute; top:0; left:0; pointer-events:auto; z-index:0;"></div>`);
        }

        if (!container.querySelector(".player-click-shield")) {
            container.insertAdjacentHTML("beforeend", `<div class="player-click-shield" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:8; cursor:pointer; background:transparent;"></div>`);
        }

        if (!container.querySelector(".player-subtitles-overlay")) {
            container.insertAdjacentHTML("beforeend", `
                <div class="player-subtitles-overlay">
                    <span class="player-subtitle-cue"></span>
                </div>`);
        }

        if (!container.querySelector(".player-nudge")) {
            container.insertAdjacentHTML("beforeend", `<div class="player-nudge"></div>`);
        }

        if (!container.querySelector(".player-simulated-canvas")) {
            container.insertAdjacentHTML("afterbegin", `<canvas class="player-simulated-canvas"></canvas>`);
        }

        if (!container.querySelector(".player-error-overlay")) {
            container.insertAdjacentHTML("beforeend", `
                <div class="player-error-overlay" style="display:none">
                    <div class="player-error-box">
                        <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: var(--primary); margin-bottom: 1rem;"></i>
                        <p class="error-msg">The video could not be loaded or is in an unsupported format.</p>
                        <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 1.25rem;">
                            <button class="btn btn-primary error-simulate-btn" style="padding: 0.65rem 1.5rem;">Play Offline Preview</button>
                            <button class="btn btn-secondary error-dismiss-btn" style="padding: 0.65rem 1.5rem;">Close</button>
                        </div>
                    </div>
                </div>`);
            container.querySelector(".error-dismiss-btn")?.addEventListener("click", () => {
                this.closePlayer();
            });
            container.querySelector(".error-simulate-btn")?.addEventListener("click", () => {
                this.startSimulatedPlayback();
            });
        }

        if (!container.querySelector(".auto-next-overlay")) {
            container.insertAdjacentHTML("beforeend", `
                <div class="auto-next-overlay" style="display:none">
                    <div class="auto-next-card">
                        <span>Next Episode in <span class="countdown-number">5</span>s</span>
                        <button class="cancel-auto-next btn btn-secondary" style="padding:0.4rem 1rem; font-size:0.85rem;">Cancel</button>
                    </div>
                </div>`);
        }

        if (!container.querySelector(".player-keyboard-guide")) {
            container.insertAdjacentHTML("beforeend", `
                <div class="player-keyboard-guide" style="display:none">
                    <div class="guide-card">
                        <div class="guide-header">
                            <h3>⌨️ Keyboard Shortcuts</h3>
                            <button class="close-guide-btn"><i class="fas fa-times"></i></button>
                        </div>
                        <div class="shortcut-list">
                            <div class="shortcut-row"><kbd>Space</kbd><span class="label">Play / Pause</span></div>
                            <div class="shortcut-row"><kbd>← →</kbd><span class="label">Seek ±10 seconds</span></div>
                            <div class="shortcut-row"><kbd>↑ ↓</kbd><span class="label">Volume ±10%</span></div>
                            <div class="shortcut-row"><kbd>F</kbd><span class="label">Toggle Fullscreen</span></div>
                            <div class="shortcut-row"><kbd>M</kbd><span class="label">Mute / Unmute</span></div>
                            <div class="shortcut-row"><kbd>Esc</kbd><span class="label">Exit Player</span></div>
                        </div>
                    </div>
                </div>`);

            container.querySelector(".close-guide-btn")?.addEventListener("click", () => {
                container.querySelector(".player-keyboard-guide").style.display = "none";
            });

            this.modal.querySelector(".keyboard-help-btn")?.addEventListener("click", (e) => {
                e.stopPropagation();
                const guide = container.querySelector(".player-keyboard-guide");
                const isOpen = guide.style.display !== "none";
                guide.style.display = isOpen ? "none" : "flex";
                if (!isOpen) this.video.pause();
            });
        }
    }

    // ══════════════════════════════════════════════════════════════
    //  LOCAL VIDEO CHECK
    // ══════════════════════════════════════════════════════════════
    async checkLocalVideo(mediaId, episodeId = null) {
        // Look inside /videos/ directory
        const filename = episodeId ? `${episodeId}.mp4` : `${mediaId}.mp4`;
        const localUrl = `videos/${filename}`;
        try {
            const response = await fetch(localUrl, { method: "HEAD" });
            if (response.ok) {
                return localUrl;
            }
        } catch (e) {
            // Fetch/HEAD failed or not supported (local dev filesystem check)
        }
        return null;
    }

    // ══════════════════════════════════════════════════════════════
    //  LOAD MEDIA — Netflix-style instant playback
    // ══════════════════════════════════════════════════════════════
    async loadMedia(mediaId, title, streamUrl, episodes = [], activeEpisodeIdx = 0, sources = []) {
        this.mediaId          = mediaId;
        this.mediaTitle       = title;
        this.episodes         = episodes;
        this.activeEpisodeIdx = activeEpisodeIdx;
        this.videoSources     = sources;

        // Stop any previous simulated playback
        this.stopSimulatedPlaybackLoop();
        this.isSimulated = false;
        if (this.canvasAnimationId) {
            cancelAnimationFrame(this.canvasAnimationId);
            this.canvasAnimationId = null;
        }

        // Stop any YouTube progress loops
        this.stopYouTubeProgressLoop();
        this.isYouTube = false;
        clearTimeout(this.ytLoadTimeout);

        const canvas = this.modal.querySelector(".player-simulated-canvas");
        if (canvas) canvas.style.display = "none";

        // Update displayed title
        if (this.titleElement) {
            let label = title;
            if (episodes.length > 0) {
                label += ` · E${activeEpisodeIdx + 1}: "${episodes[activeEpisodeIdx].title}"`;
            }
            this.titleElement.textContent = label;
        }

        const episode = episodes.length > 0 ? episodes[activeEpisodeIdx] : null;
        const episodeId = episode ? episode.id : null;
        let finalUrl = episode ? episode.videoUrl : streamUrl;

        // Set poster image immediately — eliminates black screen before video loads
        const posterImg = this.modal.querySelector(".player-poster");
        if (posterImg) {
            const item = window.Database ? Database.getById(mediaId) : null;
            const posterSrc = item ? (item.poster || item.thumbnail || item.backdrop || "") : "";
            if (posterSrc) {
                posterImg.src = posterSrc;
                posterImg.style.opacity = "1";
                posterImg.classList.remove("hidden");
            }
        }

        // Hide error overlay
        const errEl = this.modal.querySelector(".player-error-overlay");
        if (errEl) errEl.style.display = "none";

        // Open modal (instant — no fade delay)
        this.modal.classList.add("active");

        // Hide auto-next
        const autoNext = this.modal.querySelector(".auto-next-overlay");
        if (autoNext) autoNext.style.display = "none";

        // Show controls
        const overlay = this.modal.querySelector(".player-controls-overlay");
        if (overlay) overlay.classList.add("visible");
        setTimeout(() => { if (overlay) overlay.classList.remove("visible"); }, 3000);

        // Fetch real YouTube Trailer ID from the database (assigned in storage.js)
        const dbItem = window.Database ? Database.getById(mediaId) : null;
        let ytId = dbItem ? dbItem.ytId : null;
        
        // If it's a series episode, find the episode's ytId
        if (dbItem && dbItem.type === "series" && dbItem.episodes) {
            const ep = dbItem.episodes.find(e => e.id === episodeId) || dbItem.episodes[activeEpisodeIdx];
            if (ep && ep.ytId) ytId = ep.ytId;
        }

        // Check for local video file first (Disabled due to dev server false positives)
        const localUrl = null; // await this.checkLocalVideo(mediaId, episodeId);

        const ytContainer = this.modal.querySelector("#player-youtube");

        // Always use YouTube embed if a YouTube video ID exists in our mapping
        const useYouTube = !!ytId;

        if (useYouTube) {
            // ━━━ YOUTUBE: simple iframe embed — works on http/https only
            this.isSimulated = false;
            this.isYouTube = true;
            this.video.pause();
            this.video.style.display = "none";
            this.loadYouTubeEmbed(ytId);

        } else if (localUrl) {
            // ━━━ LOCAL FILE: native HTML5, instant playback
            this.isSimulated = false;
            this.isYouTube = false;
            if (ytContainer) ytContainer.style.display = "none";
            this.video.style.display = "block";
            this.video.muted = false;
            this.populateQualityMenu(sources, localUrl);
            this.loadVideoSource(localUrl);

        } else if (finalUrl) {
            // ━━━ NATIVE STREAM: remote MP4/WebM/HLS (file:// protocol or no YT id)
            this.isSimulated = false;
            this.isYouTube = false;
            if (ytContainer) ytContainer.style.display = "none";
            this.video.style.display = "block";
            this.populateQualityMenu(sources, finalUrl);
            this.loadVideoSource(finalUrl);

        } else {
            // ━━━ FALLBACK: cinematic simulated player
            this.startSimulatedPlayback();
        }
    }

    // ══════════════════════════════════════════════════════════════
    //  YOUTUBE EMBED — Simple iframe, NO IFrame API, NO buffering
    // ══════════════════════════════════════════════════════════════
    loadYouTubeEmbed(ytId) {
        const ytContainer = this.modal.querySelector("#player-youtube");
        if (!ytContainer) return;
        
        ytContainer.style.display = "block";
        
        // We use autoplay=1 so it plays automatically when modal opens.
        // We don't use mute=1 because the user wants it to be audible.
        const embedUrl = `https://www.youtube.com/embed/${ytId}?autoplay=1&controls=1&rel=0&modestbranding=1&playsinline=1&color=white`;
        
        ytContainer.innerHTML = `<iframe 
            width="100%" 
            height="100%" 
            src="${embedUrl}" 
            title="YouTube video player" 
            frameborder="0" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
            allowfullscreen>
        </iframe>`;
    }

    // ══════════════════════════════════════════════════════════════
    //  LOAD VIDEO SOURCE — Native HTML5, instant canplay playback
    // ══════════════════════════════════════════════════════════════
    loadVideoSource(url) {
        if (!url) {
            this.startSimulatedPlayback();
            return;
        }

        // Destroy any existing HLS instance
        if (this.hlsInstance) {
            this.hlsInstance.destroy();
            this.hlsInstance = null;
        }

        // Add native-mode class so our footer controls are visible and clickable
        const overlay = this.modal.querySelector(".player-controls-overlay");
        if (overlay) overlay.classList.add("native-mode");

        // Show click shield for click-to-pause on native video
        const shield = this.modal.querySelector(".player-click-shield");
        if (shield) shield.style.display = "block";

        const posterImg = this.modal.querySelector(".player-poster");
        const isHLS = url.toLowerCase().includes(".m3u8");

        // Handler to run when video is ready to play instantly
        const onCanPlay = () => {
            // Fade out poster — video has its first frame rendered
            if (posterImg) posterImg.classList.add("hidden");
            this.updatePlayBtn(true);
            this.restoreProgress();
        };

        if (isHLS && window.Hls && Hls.isSupported()) {
            this.hlsInstance = new Hls({
                enableWorker: true,
                maxBufferLength: 30,
                maxMaxBufferLength: 60,
                startLevel: -1, // auto quality
            });
            this.hlsInstance.loadSource(url);
            this.hlsInstance.attachMedia(this.video);
            this.hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
                this.populateHlsQualities();
                this.video.play()
                    .then(() => { this.updatePlayBtn(true); this.restoreProgress(); })
                    .catch(() => {});
                if (posterImg) posterImg.classList.add("hidden");
            });
            this.hlsInstance.on(Hls.Events.ERROR, (_, data) => {
                if (data.fatal) this.startSimulatedPlayback();
            });

        } else if (isHLS && this.video.canPlayType("application/vnd.apple.mpegurl")) {
            // Native HLS (Safari)
            this.video.src = url;
            this.video.addEventListener("canplay", onCanPlay, { once: true });
            this.video.play().catch(() => {});

        } else if (isHLS) {
            this.startSimulatedPlayback();

        } else {
            // Standard MP4/WebM — instant playback on canplay
            this.video.removeAttribute("src");
            this.video.src = url;
            this.video.preload = "auto";
            this.video.volume = 1;
            this.video.load();

            // Play as soon as first frame is available — no artificial waits
            this.video.addEventListener("canplay", onCanPlay, { once: true });

            this.video.play()
                .then(() => {
                    this.updatePlayBtn(true);
                    // Unmute after successful autoplay — gives audio immediately
                    this.video.muted = false;
                    this.setVolume(1);
                    this.updateVolumeBarSlider(1);
                })
                .catch((e) => {
                    // Autoplay blocked — unmute for when user presses play
                    this.video.muted = false;
                    console.warn("Autoplay blocked:", e);
                });
        }

        this.startProgressLogger();
    }

    populateQualityMenu(sources, activeUrl) {
        const menu = this.modal.querySelector("#quality-menu");
        if (!menu) return;

        if (sources && sources.length > 0) {
            menu.innerHTML = sources.map((s, i) =>
                `<li class="player-menu-item${i === 0 ? " active" : ""}" data-src="${s.src}">${s.quality}</li>`
            ).join("");
            
            menu.onclick = (e) => {
                const item = e.target.closest(".player-menu-item");
                if (!item) return;
                menu.querySelectorAll(".player-menu-item").forEach(i => i.classList.remove("active"));
                item.classList.add("active");
                menu.classList.remove("open");
                const src = item.dataset.src;
                if (src && src !== this.video.src) {
                    const ct = this.video.currentTime;
                    this.loadVideoSource(src);
                    this.video.addEventListener("loadedmetadata", () => { this.video.currentTime = ct; }, { once: true });
                }
            };
        } else {
            // Default static items
            menu.innerHTML = `
                <li class="player-menu-item active" data-src="${activeUrl}">Auto</li>
                <li class="player-menu-item" data-src="${activeUrl}">1080p HD</li>
                <li class="player-menu-item" data-src="${activeUrl}">720p</li>
                <li class="player-menu-item" data-src="${activeUrl}">480p</li>`;
                
            menu.onclick = (e) => {
                const item = e.target.closest(".player-menu-item");
                if (!item) return;
                menu.querySelectorAll(".player-menu-item").forEach(i => i.classList.remove("active"));
                item.classList.add("active");
                menu.classList.remove("open");
            };
        }
    }

    populateHlsQualities() {
        const menu = this.modal.querySelector("#quality-menu");
        if (!menu || !this.hlsInstance) return;

        const levels = this.hlsInstance.levels;
        if (!levels || levels.length === 0) return;

        let html = `<li class="player-menu-item active" data-level="-1">Auto</li>`;
        for (let i = levels.length - 1; i >= 0; i--) {
            const lvl = levels[i];
            const name = lvl.height ? `${lvl.height}p` : `${Math.round(lvl.bitrate / 1000)}kbps`;
            html += `<li class="player-menu-item" data-level="${i}">${name}</li>`;
        }
        menu.innerHTML = html;

        // Custom HLS quality switching handler
        menu.onclick = (e) => {
            const item = e.target.closest(".player-menu-item");
            if (!item) return;
            const lvlIdx = parseInt(item.dataset.level);
            this.hlsInstance.currentLevel = lvlIdx;

            menu.querySelectorAll(".player-menu-item").forEach(i => i.classList.remove("active"));
            item.classList.add("active");
            menu.classList.remove("open");
            this.showNudge(`Quality: ${item.textContent}`);
        };
    }

    // ══════════════════════════════════════════════════════════════
    //  PROGRESS TRACKING
    // ══════════════════════════════════════════════════════════════
    restoreProgress() {
        if (!window.Database) return;
        const saved = Database.getProgress(this.mediaId);
        if (saved && saved.time > 5) {
            const seek = () => { this.video.currentTime = saved.time; };
            this.video.readyState >= 1 ? seek() : this.video.addEventListener("loadedmetadata", seek, { once: true });
            this.showNudge("Resumed from last watched position");
        }
    }

    saveProgress() {
        if (!this.mediaId || !window.Database) return;
        if (this.isSimulated) {
            Database.saveProgress(this.mediaId, this.simulatedTime, this.simulatedDuration);
        } else if (this.isYouTube) {
            if (!this.ytDuration) return;
            Database.saveProgress(this.mediaId, this.ytTime, this.ytDuration);
        } else {
            if (!this.video.duration) return;
            Database.saveProgress(this.mediaId, this.video.currentTime, this.video.duration);
        }
    }

    startProgressLogger() {
        clearInterval(this.progressInterval);
        this.progressInterval = setInterval(() => this.saveProgress(), 5000);
    }

    // ══════════════════════════════════════════════════════════════
    //  CONTROLS
    // ══════════════════════════════════════════════════════════════
    initControls() {
        const q   = (s) => this.modal.querySelector(s);

        const playBtn   = q(".play-pause-toggle");
        const backBtn   = q(".player-back-btn");
        const timeline  = q(".player-timeline-container");
        const fillBar   = q(".player-progress-filled");
        const bufferBar = q(".player-buffer-bar");
        const timeLabel = q(".player-time-label");
        const volBtn    = q(".volume-toggle");
        const volSlider = q(".player-volume-slider");
        const volFilled = q(".player-volume-filled");
        const tooltip   = q(".player-time-tooltip");
        const speedBtn  = q(".speed-menu-btn");
        const speedMenu = q("#speed-menu");
        const qualBtn   = q(".quality-menu-btn");
        const qualMenu  = q("#quality-menu");
        const subBtn    = q(".subtitle-toggle");
        const pipBtn    = q(".pip-toggle");
        const fullBtn   = q(".fullscreen-toggle");
        const spinner   = q(".player-status-spinner");
        const overlay   = q(".player-controls-overlay");

        // ── Play/Pause ──────────────────────────────────────────
        if (playBtn) playBtn.addEventListener("click", (e) => { e.stopPropagation(); this.togglePlay(); });
        this.video.addEventListener("click", () => this.togglePlay());
        const shield = q(".player-click-shield");
        if (shield) shield.addEventListener("click", () => this.togglePlay());

        // ── Back button ─────────────────────────────────────────
        if (backBtn) backBtn.addEventListener("click", () => this.closePlayer());

        // ── Video state ─────────────────────────────────────────
        this.video.addEventListener("play",    () => this.updatePlayBtn(true));
        this.video.addEventListener("pause",   () => this.updatePlayBtn(false));
        this.video.addEventListener("waiting", () => { if (spinner) spinner.style.display = "flex"; });
        this.video.addEventListener("playing", () => { if (spinner) spinner.style.display = "none"; });
        this.video.addEventListener("canplay", () => { if (spinner) spinner.style.display = "none"; });
        this.video.addEventListener("ended",   () => this.handlePlaybackEnd());
        this.video.addEventListener("error",   () => {
            // Automatically fall back to simulated cinematic player on load error
            // Prevent infinite loop if the fallback itself errors
            if (this.video.src === "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4") {
                console.error("Fallback video also failed to load.");
                const errOverlay = this.modal.querySelector(".player-error-overlay");
                if (errOverlay) {
                    errOverlay.style.display = "flex";
                    const msgEl = errOverlay.querySelector(".error-msg");
                    if (msgEl) msgEl.textContent = "The video could not be loaded. Please check your internet connection.";
                }
                return;
            }
            this.startSimulatedPlayback();
        });

        // ── Progress bar ─────────────────────────────────────────
        this.video.addEventListener("timeupdate", () => {
            if (this.isSimulated) return;
            this.updateProgressUI(this.video.currentTime, this.video.duration);
        });

        // ── Buffer bar ───────────────────────────────────────────
        this.video.addEventListener("progress", () => {
            if (this.video.buffered.length && this.video.duration) {
                const end = this.video.buffered.end(this.video.buffered.length - 1);
                if (bufferBar) bufferBar.style.width = `${(end / this.video.duration) * 100}%`;
            }
        });

        // ── Timeline scrub ───────────────────────────────────────
        if (timeline) {
            let isDragging = false;

            const getPct = (clientX) => {
                const rect = timeline.getBoundingClientRect();
                return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            };

            const doScrub = (pct) => {
                const duration = this.isSimulated ? this.simulatedDuration : this.video.duration;
                if (!duration) return;
                if (this.isSimulated) {
                    this.simulatedTime = pct * duration;
                    this.updateProgressUI(this.simulatedTime, duration);
                    this.saveProgress();
                } else {
                    this.video.currentTime = pct * duration;
                    if (fillBar) fillBar.style.width = `${pct * 100}%`;
                }
            };

            const showTooltip = (pct) => {
                if (!tooltip) return;
                const duration = this.isSimulated ? this.simulatedDuration : this.video.duration;
                tooltip.textContent = this.formatTime(pct * (duration || 0));
                tooltip.style.left = `${Math.max(2, Math.min(97, pct * 100))}%`;
                tooltip.style.opacity = "1";
                tooltip.style.display = "block";
            };

            timeline.addEventListener("mousemove", (e) => {
                const pct = getPct(e.clientX);
                showTooltip(pct);
                if (isDragging) doScrub(pct);
            });
            timeline.addEventListener("mouseleave", () => { if (tooltip) tooltip.style.display = "none"; isDragging = false; });
            timeline.addEventListener("mousedown",  (e) => { isDragging = true; doScrub(getPct(e.clientX)); });
            document.addEventListener("mousemove",  (e) => { if (isDragging) doScrub(getPct(e.clientX)); });
            document.addEventListener("mouseup",    () => { isDragging = false; });

            // Touch support
            timeline.addEventListener("touchstart", (e) => { isDragging = true; doScrub(getPct(e.touches[0].clientX)); }, { passive: true });
            timeline.addEventListener("touchmove",  (e) => { if (isDragging) doScrub(getPct(e.touches[0].clientX)); }, { passive: true });
            timeline.addEventListener("touchend",   () => { isDragging = false; }, { passive: true });
        }

        // ── Volume ───────────────────────────────────────────────
        if (volBtn) volBtn.addEventListener("click", () => this.toggleMute());

        if (volSlider) {
            let draggingVol = false;
            const setVol = (clientX) => {
                const rect = volSlider.getBoundingClientRect();
                const vol = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
                this.video.volume = vol;
                this.video.muted = vol === 0;
                if (volFilled) volFilled.style.width = `${vol * 100}%`;
                this.updateVolumeIcon(vol);
            };
            volSlider.addEventListener("mousedown", (e) => { draggingVol = true; setVol(e.clientX); });
            document.addEventListener("mousemove", (e) => { if (draggingVol) setVol(e.clientX); });
            document.addEventListener("mouseup", () => { draggingVol = false; });
        }

        // ── Playback speed ───────────────────────────────────────
        if (speedBtn && speedMenu) {
            speedBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                speedMenu.classList.toggle("open");
                if (qualMenu) qualMenu.classList.remove("open");
            });
            speedMenu.addEventListener("click", (e) => {
                const item = e.target.closest(".player-menu-item");
                if (!item) return;
                this.video.playbackRate = parseFloat(item.dataset.speed || 1);
                speedMenu.querySelectorAll(".player-menu-item").forEach(i => i.classList.remove("active"));
                item.classList.add("active");
                speedMenu.classList.remove("open");
                this.showNudge(`Speed: ${item.textContent}`);
            });
        }

        // ── Quality ──────────────────────────────────────────────
        if (qualBtn && qualMenu) {
            qualBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                qualMenu.classList.toggle("open");
                if (speedMenu) speedMenu.classList.remove("open");
            });
        }

        // ── Subtitles ────────────────────────────────────────────
        if (subBtn) {
            subBtn.classList.add("active");
            subBtn.addEventListener("click", () => {
                this.subtitlesEnabled = !this.subtitlesEnabled;
                subBtn.classList.toggle("active", this.subtitlesEnabled);
                const sub = this.modal.querySelector(".player-subtitles-overlay");
                if (sub) sub.style.visibility = this.subtitlesEnabled ? "visible" : "hidden";
                this.showNudge(this.subtitlesEnabled ? "Subtitles: On" : "Subtitles: Off");
            });
        }

        // ── Picture-in-Picture ───────────────────────────────────
        if (pipBtn) {
            pipBtn.addEventListener("click", async () => {
                try {
                    if (document.pictureInPictureElement) {
                        await document.exitPictureInPicture();
                    } else {
                        await this.video.requestPictureInPicture();
                    }
                } catch (e) { /* PiP not supported */ }
            });
        }

        // ── Fullscreen ───────────────────────────────────────────
        if (fullBtn) fullBtn.addEventListener("click", () => this.toggleFullscreen());

        // ── Auto-hide controls ───────────────────────────────────
        const showCtrls = () => {
            if (overlay) overlay.classList.add("visible");
            clearTimeout(this._hideTimer);
            this._hideTimer = setTimeout(() => {
                if (overlay && !this.video.paused) overlay.classList.remove("visible");
            }, 3500);
        };
        this.modal.addEventListener("mousemove",   showCtrls);
        this.modal.addEventListener("touchstart",  showCtrls, { passive: true });
        this.modal.addEventListener("mouseleave",  () => {
            if (overlay && !this.video.paused) overlay.classList.remove("visible");
        });

        // ── Close menus on outside click ─────────────────────────
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".player-menu-container")) {
                if (speedMenu) speedMenu.classList.remove("open");
                if (qualMenu)  qualMenu.classList.remove("open");
            }
        });
    }

    // ══════════════════════════════════════════════════════════════
    //  KEYBOARD SHORTCUTS
    // ══════════════════════════════════════════════════════════════
    bindShortcuts() {
        window.addEventListener("keydown", (e) => {
            if (!this.modal.classList.contains("active")) return;
            if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;

            switch (e.code) {
                case "Space":
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case "ArrowLeft":
                    e.preventDefault();
                    this.seek(-10);
                    this.showNudge("⏪  −10s");
                    break;
                case "ArrowRight":
                    e.preventDefault();
                    this.seek(10);
                    this.showNudge("⏩  +10s");
                    break;
                case "ArrowUp":
                    e.preventDefault();
                    this.setVolume(Math.min(1, this.video.volume + 0.1));
                    this.showNudge(`🔊  ${Math.round(this.video.volume * 100)}%`);
                    break;
                case "ArrowDown":
                    e.preventDefault();
                    this.setVolume(Math.max(0, this.video.volume - 0.1));
                    this.showNudge(`🔉  ${Math.round(this.video.volume * 100)}%`);
                    break;
                case "KeyF":
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case "KeyM":
                    e.preventDefault();
                    this.toggleMute();
                    this.showNudge(this.video.muted ? "🔇  Muted" : "🔊  Unmuted");
                    break;
                case "Escape":
                    this.closePlayer();
                    break;
            }
        });
    }

    // ══════════════════════════════════════════════════════════════
    //  PLAYBACK CONTROLS
    // ══════════════════════════════════════════════════════════════
    togglePlay() {
        if (this.isSimulated) {
            this.simulatedPaused = !this.simulatedPaused;
            this.updatePlayBtn(!this.simulatedPaused);
            if (!this.simulatedPaused) {
                this.startSimulatedPlaybackLoop();
            } else {
                this.stopSimulatedPlaybackLoop();
            }
        } else if (this.isYouTube) {
            // For YouTube iframe: toggle the paused state visually
            // (we can't control the iframe playback directly without IFrame API)
            // Instead, we unmute the native video if user clicks — noop for visual toggle
            this.ytPaused = !this.ytPaused;
            this.updatePlayBtn(!this.ytPaused);
        } else {
            if (this.video.paused) {
                this.video.play().catch(() => {});
                // If video was muted (autoplay), unmute on first explicit user interaction
                if (this.video.muted && this.video.currentTime < 1) {
                    this.video.muted = false;
                    this.setVolume(1);
                }
            } else {
                this.video.pause();
            }
        }
    }

    toggleMute() {
        this.video.muted = !this.video.muted;
        const vol = this.video.muted ? 0 : this.video.volume;
        this.updateVolumeIcon(vol);
        this.updateVolumeBarSlider(vol);
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            this.modal.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    }

    updatePlayBtn(isPlaying) {
        const icon = this.modal.querySelector(".play-pause-toggle i");
        if (icon) icon.className = isPlaying ? "fas fa-pause" : "fas fa-play";
    }

    updateVolumeIcon(vol) {
        const icon = this.modal.querySelector(".volume-toggle i");
        if (!icon) return;
        icon.className = (vol === 0 || this.video.muted)
            ? "fas fa-volume-mute"
            : vol < 0.5 ? "fas fa-volume-down" : "fas fa-volume-up";
    }

    updateVolumeBarSlider(vol) {
        const vf = this.modal.querySelector(".player-volume-filled");
        if (vf) vf.style.width = `${vol * 100}%`;
        this.updateVolumeIcon(vol);
    }

    // ══════════════════════════════════════════════════════════════
    //  SUBTITLES
    // ══════════════════════════════════════════════════════════════
    updateSubtitles() {
        if (!this.subtitlesEnabled) return;
        const sub  = this.modal.querySelector(".player-subtitles-overlay");
        const cueEl= sub?.querySelector(".player-subtitle-cue");
        if (!cueEl) return;
        const t = this.isYouTube ? this.ytTime : (this.isSimulated ? this.simulatedTime : this.video.currentTime);
        const active = this.cues.find(c => t >= c.start && t <= c.end);
        if (active) {
            cueEl.textContent = active.text;
            cueEl.classList.add("active");
            if (sub) sub.style.display = "block";
        } else {
            cueEl.classList.remove("active");
            if (sub) sub.style.display = "none";
        }
    }

    // ══════════════════════════════════════════════════════════════
    //  PLAYBACK END / AUTO-NEXT EPISODE
    // ══════════════════════════════════════════════════════════════
    handlePlaybackEnd() {
        this.saveProgress();
        if (this.episodes.length > 0 && this.activeEpisodeIdx < this.episodes.length - 1) {
            const panel = this.modal.querySelector(".auto-next-overlay");
            if (!panel) return;
            panel.style.display = "flex";
            let cnt = 5;
            const numEl = panel.querySelector(".countdown-number");
            if (numEl) numEl.textContent = cnt;

            const timer = setInterval(() => {
                cnt--;
                if (numEl) numEl.textContent = cnt;
                if (cnt <= 0) {
                    clearInterval(timer);
                    panel.style.display = "none";
                    this.loadMedia(this.mediaId, this.mediaTitle, "", this.episodes, this.activeEpisodeIdx + 1, this.videoSources);
                }
            }, 1000);

            panel.querySelector(".cancel-auto-next")?.addEventListener("click", () => {
                clearInterval(timer);
                panel.style.display = "none";
            }, { once: true });
        }
    }

    // ══════════════════════════════════════════════════════════════
    //  CLOSE PLAYER
    // ══════════════════════════════════════════════════════════════
    closePlayer() {
        this.saveProgress();

        this.video.pause();
        this.video.removeAttribute("src");
        this.video.load();

        if (this.hlsInstance) {
            this.hlsInstance.destroy();
            this.hlsInstance = null;
        }

        clearInterval(this.progressInterval);
        clearTimeout(this._hideTimer);

        // Stop YouTube iframe and loop
        this.stopYouTubeProgressLoop();
        this.isYouTube = false;
        this.ytTime = 0;
        this.ytDuration = 0;
        // Clear old IFrame API reference if it exists
        if (this.ytPlayer) {
            try { this.ytPlayer.destroy(); } catch(e) {}
            this.ytPlayer = null;
        }
        const ytContainer = this.modal.querySelector("#player-youtube");
        if (ytContainer) {
            ytContainer.style.display = "none";
            // Remove the iframe src to stop audio immediately
            ytContainer.innerHTML = "";
        }

        // Restore video element visibility
        this.video.style.display = "block";

        // Reset poster (show it for next open)
        const posterImg = this.modal.querySelector(".player-poster");
        if (posterImg) {
            posterImg.classList.remove("hidden");
            posterImg.src = "";
        }

        // Stop simulated loops
        this.stopSimulatedPlaybackLoop();
        this.isSimulated = false;
        if (this.canvasAnimationId) {
            cancelAnimationFrame(this.canvasAnimationId);
            this.canvasAnimationId = null;
        }
        const canvas = this.modal.querySelector(".player-simulated-canvas");
        if (canvas) canvas.style.display = "none";

        // Reset overlay mode and click shield
        const overlayEl = this.modal.querySelector(".player-controls-overlay");
        if (overlayEl) overlayEl.classList.remove("native-mode", "visible");
        const shield = this.modal.querySelector(".player-click-shield");
        if (shield) shield.style.display = "none";

        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

        this.modal.classList.remove("active");

        if (typeof renderDashboard === "function") renderDashboard();
        if (typeof renderContinueStreaming === "function") renderContinueStreaming();
    }

    // ══════════════════════════════════════════════════════════════
    //  NUDGE INDICATOR
    // ══════════════════════════════════════════════════════════════
    showNudge(text) {
        const nudge = this.modal.querySelector(".player-nudge");
        if (!nudge) return;
        nudge.textContent = text;
        nudge.classList.add("visible");
        clearTimeout(this._nudgeTimer);
        this._nudgeTimer = setTimeout(() => nudge.classList.remove("visible"), 900);
    }

    // ══════════════════════════════════════════════════════════════
    //  ERROR DISPLAY
    // ══════════════════════════════════════════════════════════════
    showError(msg) {
        const overlay = this.modal.querySelector(".player-error-overlay");
        const msgEl   = this.modal.querySelector(".error-msg");
        if (overlay) overlay.style.display = "flex";
        if (msgEl)   msgEl.textContent = msg;
    }

    // ══════════════════════════════════════════════════════════════
    //  UTILITIES
    // ══════════════════════════════════════════════════════════════
    formatTime(secs) {
        if (!secs || isNaN(secs)) return "0:00";
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = Math.floor(secs % 60);
        return h > 0
            ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
            : `${m}:${String(s).padStart(2, "0")}`;
    }

    // ══════════════════════════════════════════════════════════════
    //  SIMULATED PLAYBACK (OFFLINE/CORS FALLBACK)
    // ══════════════════════════════════════════════════════════════
    seek(seconds) {
        if (this.isSimulated) {
            this.simulatedTime = Math.max(0, Math.min(this.simulatedDuration, this.simulatedTime + seconds));
            this.updateProgressUI(this.simulatedTime, this.simulatedDuration);
            this.saveProgress();
        } else {
            this.video.currentTime = Math.max(0, Math.min(this.video.duration || 0, this.video.currentTime + seconds));
        }
    }

    startSimulatedPlayback() {
        // Instead of showing the fake canvas player, load a real video that always works
        clearTimeout(this.ytLoadTimeout);
        this.stopYouTubeProgressLoop();
        this.isYouTube = false;
        this.isSimulated = false;

        // Hide YouTube container
        const ytContainer = this.modal.querySelector("#player-youtube");
        if (ytContainer) { ytContainer.style.display = "none"; ytContainer.innerHTML = ""; }

        // Use reliable Google CDN MP4 as guaranteed fallback
        const FALLBACK_MP4 = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
        this.video.style.display = "block";

        const overlay = this.modal.querySelector(".player-controls-overlay");
        if (overlay) overlay.classList.add("native-mode");
        const shield = this.modal.querySelector(".player-click-shield");
        if (shield) shield.style.display = "block";

        this.video.removeAttribute("src");
        this.video.src = FALLBACK_MP4;
        this.video.preload = "auto";
        this.video.muted = true;
        this.video.load();

        this.video.addEventListener("canplay", () => {
            const posterImg = this.modal.querySelector(".player-poster");
            if (posterImg) posterImg.classList.add("hidden");
            this.video.muted = false;
            this.setVolume(1);
            this.updatePlayBtn(true);
        }, { once: true });

        this.video.play()
            .then(() => { this.video.muted = false; this.setVolume(1); this.updatePlayBtn(true); })
            .catch(() => {});

        this.startProgressLogger();
    }

    startSimulatedPlaybackLoop() {
        this.stopSimulatedPlaybackLoop();
        this.simulatedInterval = setInterval(() => {
            if (this.simulatedPaused) return;

            // Increment virtual time
            this.simulatedTime += 1 * this.playbackSpeed;

            // Handle completion
            if (this.simulatedTime >= this.simulatedDuration) {
                this.simulatedTime = this.simulatedDuration;
                this.stopSimulatedPlaybackLoop();
                this.handlePlaybackEnd();
                return;
            }

            // Update UI
            this.updateProgressUI(this.simulatedTime, this.simulatedDuration);
            this.saveProgress();
        }, 1000);
    }

    stopSimulatedPlaybackLoop() {
        if (this.simulatedInterval) {
            clearInterval(this.simulatedInterval);
            this.simulatedInterval = null;
        }
    }

    startCanvasAnimation(canvas) {
        const ctx = canvas.getContext("2d");
        let angle = 0;
        
        // Load backdrop image dynamically
        const img = new Image();
        const item = Database.getById(this.mediaId);
        if (item && item.backdrop) {
            img.src = item.backdrop;
        }
        
        const render = () => {
            if (!this.isSimulated) return;
            
            // Handle resizing
            if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
                canvas.width = canvas.clientWidth;
                canvas.height = canvas.clientHeight;
            }

            const w = canvas.width;
            const h = canvas.height;

            // Draw backdrop or solid background
            if (img.complete && img.naturalWidth !== 0) {
                const imgRatio = img.naturalWidth / img.naturalHeight;
                const canvasRatio = w / h;
                let drawW = w;
                let drawH = h;
                let drawX = 0;
                let drawY = 0;
                
                if (canvasRatio > imgRatio) {
                    drawH = w / imgRatio;
                    drawY = (h - drawH) / 2;
                } else {
                    drawW = h * imgRatio;
                    drawX = (w - drawW) / 2;
                }
                
                ctx.drawImage(img, drawX, drawY, drawW, drawH);
                
                // Add dark vignette glass overlay
                ctx.fillStyle = "rgba(10, 10, 15, 0.8)";
                ctx.fillRect(0, 0, w, h);
            } else {
                ctx.fillStyle = "#0c0c14";
                ctx.fillRect(0, 0, w, h);

                // Draw grid in background if no image is loaded yet
                ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
                ctx.lineWidth = 1;
                const grid = 40;
                for (let x = 0; x < w; x += grid) {
                    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
                }
                for (let y = 0; y < h; y += grid) {
                    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
                }
            }

            // Draw glowing flowing sine waves
            const midY = h / 2;
            const waveCount = 3;
            const colors = [
                "rgba(229, 9, 20, 0.6)",   // Netflix Red
                "rgba(14, 165, 233, 0.5)", // Cyan Glow
                "rgba(139, 92, 246, 0.4)"  // Violet Glow
            ];

            if (!this.simulatedPaused) {
                angle += 0.015 * this.playbackSpeed;
            }

            for (let j = 0; j < waveCount; j++) {
                ctx.beginPath();
                ctx.strokeStyle = colors[j];
                ctx.lineWidth = 3 - j * 0.5;
                ctx.shadowBlur = 15;
                ctx.shadowColor = colors[j];

                for (let x = 0; x < w; x++) {
                    const amplitude = (h * 0.15) / (j + 1) * (this.simulatedPaused ? 0.3 : 1);
                    const frequency = 0.003 * (j + 1);
                    const phase = angle * (j + 1) * 1.5;
                    const y = midY + Math.sin(x * frequency + phase) * amplitude + Math.cos(x * 0.001 + phase) * (amplitude * 0.3);
                    
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            
            // Reset shadow
            ctx.shadowBlur = 0;

            // Draw Title and Status Overlay Card
            ctx.fillStyle = "rgba(20, 20, 30, 0.85)";
            ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
            ctx.lineWidth = 1;
            
            const cardW = 380;
            const cardH = 135;
            const cardX = (w - cardW) / 2;
            const cardY = h - 220;
            
            ctx.beginPath();
            ctx.roundRect(cardX, cardY, cardW, cardH, 12);
            ctx.fill();
            ctx.stroke();

            // Card Text details
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 18px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(this.mediaTitle || "Stream Flix Preview", w / 2, cardY + 35);

            ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
            ctx.font = "14px sans-serif";
            ctx.fillText("Interactive Cinematic Preview", w / 2, cardY + 65);

            ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
            ctx.font = "12px sans-serif";
            ctx.fillText("Drop local video in /videos to play natively", w / 2, cardY + 85);

            ctx.fillStyle = "rgba(229, 9, 20, 0.95)";
            ctx.font = "bold 12px sans-serif";
            ctx.fillText(this.simulatedPaused ? "⏸  PAUSED" : "▶  PLAYING", w / 2, cardY + 115);

            this.canvasAnimationId = requestAnimationFrame(render);
        };
        
        render();
    }

    updateProgressUI(currentTime, duration) {
        if (!duration) return;
        const pct = (currentTime / duration) * 100;
        const fillBar = this.modal.querySelector(".timeline-fill");
        const timeLabel = this.modal.querySelector(".player-time-label");
        
        if (fillBar) fillBar.style.width = `${pct}%`;
        if (timeLabel) {
            timeLabel.textContent = `${this.formatTime(currentTime)} / ${this.formatTime(duration)}`;
        }
        this.updateSubtitles();
    }

    getProgressFromStorage() {
        if (!window.Database) return 0;
        const saved = Database.getProgress(this.mediaId);
        return (saved && saved.time > 5) ? saved.time : 0;
    }

    // ══════════════════════════════════════════════════════════════
    //  YOUTUBE DIRECT STREAM RESOLUTION
    // ══════════════════════════════════════════════════════════════
    extractYouTubeId(url) {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    }

    getYouTubeStreamUrl(ytId) {
        // Rotatable list of reliable public Invidious instances to fetch raw MP4 stream
        const instances = [
            "https://invidious.privacydev.net",
            "https://yewtu.be",
            "https://invidious.nerd.one",
            "https://iv.ggtyler.dev"
        ];
        // Select a random instance to distribute traffic load
        const idx = Math.floor(Math.random() * instances.length);
        return `${instances[idx]}/latest_version?id=${ytId}&quality=hd720&local=true`;
    }

    // loadYouTubeVideo removed — replaced by loadYouTubeEmbed (simple iframe, no API, no buffering)

    startYouTubeProgressLoop() {
        this.stopYouTubeProgressLoop();
        // Simple local counter — advances 1s per tick to update the progress bar display
        // (We use a plain iframe embed, so no API access to actual playback position)
        this.ytInterval = setInterval(() => {
            if (this.ytPaused) return;
            this.ytTime = (this.ytTime || 0) + 1;
            this.ytDuration = this.ytDuration || 600;
            this.updateProgressUI(this.ytTime, this.ytDuration);
            this.saveProgress();
        }, 1000);
    }

    stopYouTubeProgressLoop() {
        if (this.ytInterval) {
            clearInterval(this.ytInterval);
            this.ytInterval = null;
        }
    }

    setVolume(vol) {
        this.video.volume = Math.max(0, Math.min(1, vol));
        this.video.muted = vol === 0;
        this.updateVolumeIcon(vol);
        this.updateVolumeBarSlider(vol);
    }
}

window.CustomPlayer = CustomPlayer;

