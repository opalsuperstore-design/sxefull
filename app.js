(function () {
  "use strict";

  var cfg = window.REELS_CONFIG || {};
  var rawVideos = Array.isArray(cfg.videos) ? cfg.videos : [];
  var fallbackUrl = cfg.defaultActionUrl || "#";
  var grid = document.getElementById("rls-grid");
  if (!grid || rawVideos.length === 0) return;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var redirectTimer = null;

  function createSvgIcon(pathData, viewBox) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", viewBox || "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", pathData);
    svg.appendChild(path);
    return svg;
  }

  var ICON_PLAY = "M8 5.14v14l11-7-11-7z";
  var ICON_DOWNLOAD = "M12 16l-5-5h3V4h4v7h3l-5 5zm-7 2h14v2H5v-2z";
  var ICON_HEART = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";
  var ICON_EYE = "M12 5C7 5 2.73 8.11 1 12.5 2.73 16.89 7 20 12 20s9.27-3.11 11-7.5C21.27 8.11 17 5 12 5zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z";

  function readStore(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      try {
        return window.sessionStorage.getItem(key);
      } catch (e2) {
        return null;
      }
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      try {
        window.sessionStorage.setItem(key, value);
      } catch (e2) {
        // Storage unavailable
      }
    }
  }

  function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Guarantees a different card appears at index 0 on every page refresh,
   * cycling through all cards before any top card repeats.
   */
  function getOrderedVideos(list) {
    if (cfg.rotateTopCardOnRefresh === false || list.length <= 1) {
      return list.slice();
    }

    var count = list.length;
    var lastTop = parseInt(readStore("rls_last_top"), 10);
    var queue = [];

    try {
      var savedQueue = JSON.parse(readStore("rls_top_queue") || "[]");
      if (Array.isArray(savedQueue)) {
        queue = savedQueue.filter(function (idx) {
          return Number.isInteger(idx) && idx >= 0 && idx < count;
        });
      }
    } catch (e) {
      queue = [];
    }

    if (queue.length === 0) {
      for (var i = 0; i < count; i++) queue.push(i);
      shuffleArray(queue);
      if (!isNaN(lastTop) && queue[0] === lastTop && count > 1) {
        var swap = queue[0];
        queue[0] = queue[1];
        queue[1] = swap;
      }
    }

    var topIdx = queue.shift();
    if (!isNaN(lastTop) && topIdx === lastTop && queue.length > 0) {
      queue.push(topIdx);
      topIdx = queue.shift();
    }

    writeStore("rls_last_top", String(topIdx));
    writeStore("rls_top_queue", JSON.stringify(queue));

    var restIndices = [];
    for (var k = 0; k < count; k++) {
      if (k !== topIdx) restIndices.push(k);
    }
    shuffleArray(restIndices);

    var ordered = [list[topIdx]];
    for (var m = 0; m < restIndices.length; m++) {
      ordered.push(list[restIndices[m]]);
    }
    return ordered;
  }

  function hydrateImage(img) {
    var dataSrc = img.getAttribute("data-src");
    if (!dataSrc) return;
    img.src = dataSrc;
    img.removeAttribute("data-src");
    if (img.complete && img.naturalWidth > 0) {
      img.classList.add("is-loaded");
    }
  }

  function setupLazyImage(img, src, eager) {
    img.decoding = "async";
    img.addEventListener("load", function () {
      img.classList.add("is-loaded");
    });

    if (eager) {
      img.loading = "eager";
      img.fetchPriority = "high";
      img.src = src;
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("is-loaded");
      }
    } else {
      img.loading = "lazy";
      img.setAttribute("data-src", src);
    }
  }

  function navigateTo(url) {
    if (!url || url === "#") return;
    if (redirectTimer) {
      clearInterval(redirectTimer);
      redirectTimer = null;
    }
    window.location.assign(url);
  }

  function buildCard(v, index) {
    var targetUrl = v.url || fallbackUrl;
    var isFirst = index === 0;
    var card = document.createElement("article");
    card.className = "rls-card";
    card.addEventListener("click", function () {
      navigateTo(targetUrl);
    });

    // Cover image (top card loads eagerly; remaining cards lazy-load near viewport)
    var img = document.createElement("img");
    img.className = "rls-card-img";
    img.alt = (v.username || "Reel") + " - " + (v.caption || "");
    setupLazyImage(img, v.src, isFirst);
    card.appendChild(img);

    // Center play button
    var playBtn = document.createElement("div");
    playBtn.className = "rls-play-btn";
    playBtn.appendChild(createSvgIcon(ICON_PLAY));
    card.appendChild(playBtn);

    // Download button
    var dlBtn = document.createElement("a");
    dlBtn.className = "rls-download-btn";
    dlBtn.href = targetUrl;
    dlBtn.title = "Download";
    dlBtn.rel = "noopener noreferrer";
    dlBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (redirectTimer) clearInterval(redirectTimer);
    });
    dlBtn.appendChild(createSvgIcon(ICON_DOWNLOAD));
    dlBtn.appendChild(document.createTextNode("Download"));
    card.appendChild(dlBtn);

    // LIVE badge
    var liveBadge = document.createElement("div");
    liveBadge.className = "rls-live";
    var liveDot = document.createElement("span");
    liveDot.className = "rls-live-dot";
    var viewerCount = document.createElement("span");
    viewerCount.className = "rls-viewer-count";
    viewerCount.textContent = "\u2022 24.8K";
    liveBadge.appendChild(liveDot);
    liveBadge.appendChild(document.createTextNode("LIVE "));
    liveBadge.appendChild(viewerCount);
    card.appendChild(liveBadge);

    // Creator info
    var info = document.createElement("div");
    info.className = "rls-info";
    var infoRow = document.createElement("div");
    infoRow.className = "rls-info-row";

    var avatarWrap = document.createElement("div");
    avatarWrap.className = "rls-avatar";
    var avatarImg = document.createElement("img");
    avatarImg.alt = v.username || "Creator avatar";
    avatarImg.width = 38;
    avatarImg.height = 38;
    avatarImg.decoding = "async";
    if (isFirst) {
      avatarImg.loading = "eager";
      avatarImg.src = v.avatar;
    } else {
      avatarImg.loading = "lazy";
      avatarImg.setAttribute("data-src", v.avatar);
    }
    avatarWrap.appendChild(avatarImg);

    var textWrap = document.createElement("div");
    var userP = document.createElement("p");
    userP.className = "rls-username";
    userP.textContent = v.username || "";
    var capP = document.createElement("p");
    capP.className = "rls-caption";
    capP.textContent = v.caption || "";
    textWrap.appendChild(userP);
    textWrap.appendChild(capP);

    infoRow.appendChild(avatarWrap);
    infoRow.appendChild(textWrap);
    info.appendChild(infoRow);
    card.appendChild(info);

    // Stats bar
    var statsBar = document.createElement("div");
    statsBar.className = "rls-stats-bar";

    var likesStat = document.createElement("div");
    likesStat.className = "rls-stat rls-stat--likes";
    likesStat.appendChild(createSvgIcon(ICON_HEART));
    likesStat.appendChild(document.createTextNode(v.likes || "0"));

    var viewsStat = document.createElement("div");
    viewsStat.className = "rls-stat";
    viewsStat.appendChild(createSvgIcon(ICON_EYE));
    viewsStat.appendChild(document.createTextNode(v.views || "0"));

    statsBar.appendChild(likesStat);
    statsBar.appendChild(viewsStat);
    card.appendChild(statsBar);

    // Watch button
    var watchBtn = document.createElement("a");
    watchBtn.className = "rls-watch-btn";
    watchBtn.href = targetUrl;
    watchBtn.rel = "noopener noreferrer";
    watchBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (redirectTimer) clearInterval(redirectTimer);
    });
    watchBtn.appendChild(createSvgIcon(ICON_PLAY));
    watchBtn.appendChild(document.createTextNode(" Watch"));
    card.appendChild(watchBtn);

    return card;
  }

  // Render rotated cards in a single DOM insertion
  var orderedVideos = getOrderedVideos(rawVideos);
  var fragment = document.createDocumentFragment();
  for (var i = 0; i < orderedVideos.length; i++) {
    fragment.appendChild(buildCard(orderedVideos[i], i));
  }
  grid.appendChild(fragment);

  // Lazy-load off-screen card images & avatars only as they approach the viewport
  var lazyCards = grid.querySelectorAll(".rls-card");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries, obs) {
        for (var j = 0; j < entries.length; j++) {
          if (!entries[j].isIntersecting) continue;
          var imgs = entries[j].target.querySelectorAll("img[data-src]");
          for (var x = 0; x < imgs.length; x++) {
            hydrateImage(imgs[x]);
          }
          obs.unobserve(entries[j].target);
        }
      },
      { rootMargin: "150px 0px", threshold: 0.01 }
    );
    for (var c = 1; c < lazyCards.length; c++) {
      observer.observe(lazyCards[c]);
    }
  } else {
    var fallbackImgs = grid.querySelectorAll("img[data-src]");
    for (var f = 0; f < fallbackImgs.length; f++) {
      hydrateImage(fallbackImgs[f]);
    }
  }

  // Live viewer count simulation (paused automatically when tab is hidden)
  if (cfg.animateViewerCounts !== false) {
    var viewerEls = grid.querySelectorAll(".rls-viewer-count");
    viewerEls.forEach(function (el, idx) {
      var viewers = 15 + Math.random() * 60;
      setInterval(function () {
        if (document.hidden) return;
        viewers += Math.random() * 1.3 + 0.4;
        el.textContent = "\u2022 " + viewers.toFixed(1) + "K";
      }, 2300 + idx * 400);
    });
  }

  // Full-site countdown redirect (configured via autoRedirectSeconds in config.js)
  var seconds = Number(cfg.autoRedirectSeconds) || 0;
  if (seconds > 0 && fallbackUrl && fallbackUrl !== "#") {
    var barEl = document.getElementById("rls-countdown-bar");
    var toastEl = document.getElementById("rls-countdown-toast");
    var numEl = document.getElementById("rls-countdown-num");
    var progressEl = document.getElementById("rls-countdown-progress");

    if (barEl) barEl.hidden = false;
    if (toastEl) toastEl.hidden = false;
    if (numEl) numEl.textContent = String(seconds);

    if (progressEl) {
      progressEl.offsetWidth;
      requestAnimationFrame(function () {
        progressEl.style.transition = "width " + seconds + "s linear";
        progressEl.style.width = "0%";
      });
    }

    redirectTimer = setInterval(function () {
      seconds -= 1;
      if (numEl) numEl.textContent = String(Math.max(0, seconds));
      if (seconds <= 0) {
        navigateTo(fallbackUrl);
      }
    }, 1000);
  }
})();
