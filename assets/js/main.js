/*
 * Anything Become Zelo's Room — page interactions
 * - one-view-at-a-time navigation with browser history
 * - responsive menu
 * - lazy visitor-IP map
 * - avatar fallback
 *
 * No framework and no build step.
 */
(function () {
  "use strict";

  var DISPLAY_NAME = "Anything Become Zelo";

  /* -----------------------------------------------------------------------
   * Avatar fallback
   * --------------------------------------------------------------------- */
  var avatar = document.querySelector("[data-avatar]");
  var avatarWrap = document.querySelector("[data-avatar-wrap]");

  if (avatar && avatarWrap) {
    var setAvatarState = function (isMissing) {
      avatarWrap.classList.toggle("is-missing", isMissing);
    };

    avatar.addEventListener("load", function () {
      if (avatar.naturalWidth > 0) {
        setAvatarState(false);
      }
    });

    avatar.addEventListener("error", function () {
      setAvatarState(true);
    });

    if (avatar.complete) {
      setAvatarState(avatar.naturalWidth === 0);
    }
  }

  /* -----------------------------------------------------------------------
   * Responsive menu
   * --------------------------------------------------------------------- */
  var sidebar = document.querySelector("[data-sidebar]");
  var menuToggle = document.querySelector("[data-menu-toggle]");
  var menuLabel = document.querySelector("[data-menu-label]");
  var mobileMedia = window.matchMedia("(max-width: 900px)");

  function setMenu(open) {
    if (!sidebar || !menuToggle) {
      return;
    }

    sidebar.classList.toggle("nav-open", open);
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    menuToggle.setAttribute(
      "aria-label",
      open ? "关闭导航菜单" : "打开导航菜单"
    );

    if (menuLabel) {
      menuLabel.textContent = open ? "Close" : "Menu";
    }
  }

  if (menuToggle) {
    setMenu(false);

    menuToggle.addEventListener("click", function () {
      setMenu(!sidebar.classList.contains("nav-open"));
    });

    document.addEventListener("click", function (event) {
      if (
        !sidebar ||
        !sidebar.classList.contains("nav-open") ||
        !(event.target instanceof Node) ||
        sidebar.contains(event.target)
      ) {
        return;
      }

      setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && sidebar.classList.contains("nav-open")) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    if (typeof mobileMedia.addEventListener === "function") {
      mobileMedia.addEventListener("change", function (event) {
        if (!event.matches) {
          setMenu(false);
        }
      });
    }
  }

  /* -----------------------------------------------------------------------
   * Page-view navigation
   * --------------------------------------------------------------------- */
  var views = Array.prototype.slice.call(
    document.querySelectorAll("[data-view-title]")
  );
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll(".nav-list a[data-view-link]")
  );
  var viewStatus = document.querySelector("[data-view-status]");
  var baseTitle = document.title;
  var currentViewId = "";
  var viewIds = views.map(function (view) {
    return view.id;
  });

  function viewIdFromHash() {
    var id = window.location.hash.replace(/^#/, "");
    return viewIds.indexOf(id) >= 0 ? id : "home";
  }

  function scrollPageTop() {
    var root = document.documentElement;
    var previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousBehavior;
  }

  function updateDocumentTitle(view) {
    var label = view.getAttribute("data-view-title");
    document.title =
      label === "Home" ? baseTitle : label + " · " + DISPLAY_NAME;
  }

  function setActiveView(id, options) {
    options = options || {};

    var target = document.getElementById(id);
    if (!target || viewIds.indexOf(id) < 0) {
      target = document.getElementById("home");
      id = "home";
    }

    if (!target) {
      return;
    }

    var changed = currentViewId !== id;

    views.forEach(function (view) {
      view.classList.toggle("is-active", view === target);
    });

    navLinks.forEach(function (link) {
      var isCurrent = link.getAttribute("href") === "#" + id;
      link.classList.toggle("active", isCurrent);

      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    currentViewId = id;
    updateDocumentTitle(target);
    setMenu(false);

    if (options.scroll !== false) {
      scrollPageTop();
    }

    if (changed && viewStatus) {
      viewStatus.textContent =
        target.getAttribute("data-view-title") + " 栏目已打开";
    }

    if (id === "map") {
      ensureVisitorMap();
    }

    if (changed && options.focus) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  }

  document.addEventListener("click", function (event) {
    var target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    var link = target.closest("a[data-view-link]");

    if (!link) {
      return;
    }

    var href = link.getAttribute("href") || "";
    if (href.charAt(0) !== "#" || viewIds.indexOf(href.slice(1)) < 0) {
      return;
    }

    event.preventDefault();
    var id = href.slice(1);

    if (id !== currentViewId) {
      window.history.pushState({ view: id }, "", "#" + id);
      setActiveView(id, { focus: true });
    } else {
      setMenu(false);
      scrollPageTop();
    }
  });

  window.addEventListener("popstate", function () {
    setActiveView(viewIdFromHash(), { focus: true });
  });

  /* -----------------------------------------------------------------------
   * Visitor IP map
   * --------------------------------------------------------------------- */
  var mapElement = document.getElementById("visitor-map");
  var mapLoading = document.querySelector("[data-map-loading]");
  var mapFallback = document.querySelector("[data-map-fallback]");
  var mapFallbackTitle = document.querySelector("[data-map-fallback-title]");
  var mapFallbackText = document.querySelector("[data-map-fallback-text]");
  var mapNotice = document.querySelector("[data-map-notice]");
  var mapNoticeText = document.querySelector("[data-map-notice-text]");
  var mapReadout = document.querySelector("[data-map-readout]");
  var visitorInfo = document.querySelector("[data-visitor-info]");
  var visitorIp = document.querySelector("[data-visitor-ip]");
  var visitorPlace = document.querySelector("[data-visitor-place]");
  var visitorCoords = document.querySelector("[data-visitor-coords]");
  var locationRetry = document.querySelector("[data-location-retry]");
  var tileRetry = document.querySelector("[data-tile-retry]");

  var leafletMap = null;
  var tileLayer = null;
  var visitorLocation = null;
  var locationState = "idle";
  var tileErrors = 0;
  var anyTileLoaded = false;
  var loadingTimer = null;
  var noticeTimer = null;
  var regionNames = null;

  try {
    if (typeof Intl !== "undefined" && Intl.DisplayNames) {
      regionNames = new Intl.DisplayNames(["zh-CN"], { type: "region" });
    }
  } catch (error) {
    regionNames = null;
  }

  function countryNameFor(code) {
    if (!code) {
      return "";
    }

    if (regionNames) {
      try {
        return regionNames.of(code.toUpperCase()) || code.toUpperCase();
      } catch (error) {
        return code.toUpperCase();
      }
    }

    return code.toUpperCase();
  }

  function formatCoordinates(lat, lng) {
    var latDirection = lat >= 0 ? "N" : "S";
    var lngDirection = lng >= 0 ? "E" : "W";

    return (
      Math.abs(lat).toFixed(4) +
      "° " +
      latDirection +
      " · " +
      Math.abs(lng).toFixed(4) +
      "° " +
      lngDirection
    );
  }

  function normalizeLocation(ip, lat, lng, city, region, countryCode, countryName) {
    var numericLat = Number(lat);
    var numericLng = Number(lng);

    if (
      !ip ||
      !Number.isFinite(numericLat) ||
      !Number.isFinite(numericLng) ||
      numericLat < -90 ||
      numericLat > 90 ||
      numericLng < -180 ||
      numericLng > 180
    ) {
      throw new Error("Invalid location payload");
    }

    var country =
      countryName ||
      countryNameFor(countryCode) ||
      String(countryCode || "").toUpperCase();
    var parts = [];

    if (city) {
      parts.push(String(city));
    } else if (region) {
      parts.push(String(region));
    }

    if (country && parts.indexOf(country) === -1) {
      parts.push(country);
    }

    return {
      ip: String(ip),
      lat: numericLat,
      lng: numericLng,
      city: city ? String(city) : "",
      region: region ? String(region) : "",
      country: country || "",
      label: parts.join(" · ") || "未知位置"
    };
  }

  function fetchJson(url, timeoutMs) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () {
      controller.abort();
    }, timeoutMs);

    return window
      .fetch(url, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        headers: { Accept: "application/json" },
        signal: controller.signal
      })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timer);
      });
  }

  function getVisitorLocation() {
    var providers = [
      {
        url: "https://ipinfo.io/json",
        parse: function (data) {
          var loc = String(data.loc || "").split(",");
          return normalizeLocation(
            data.ip,
            loc[0],
            loc[1],
            data.city,
            data.region,
            data.country,
            ""
          );
        }
      },
      {
        url: "https://freeipapi.com/api/json",
        parse: function (data) {
          return normalizeLocation(
            data.ipAddress,
            data.latitude,
            data.longitude,
            data.cityName,
            data.regionName,
            data.countryCode,
            data.countryName
          );
        }
      },
      {
        url: "https://api.ip.sb/geoip",
        parse: function (data) {
          return normalizeLocation(
            data.ip,
            data.latitude,
            data.longitude,
            data.city,
            data.region,
            data.country_code,
            data.country
          );
        }
      }
    ];

    var index = 0;

    function tryNext() {
      if (index >= providers.length) {
        return Promise.reject(new Error("All IP location providers failed"));
      }

      var provider = providers[index];
      index += 1;

      return fetchJson(provider.url, 7000)
        .then(function (data) {
          return provider.parse(data);
        })
        .catch(function (error) {
          if (window.console && typeof window.console.warn === "function") {
            window.console.warn(
              "IP location provider failed: " + provider.url,
              error
            );
          }
          return tryNext();
        });
    }

    return tryNext();
  }

  function updateVisitorInfo(location) {
    if (visitorIp) {
      visitorIp.textContent = location.ip;
    }

    if (visitorPlace) {
      visitorPlace.textContent = location.label;
    }

    if (visitorCoords) {
      visitorCoords.textContent = formatCoordinates(location.lat, location.lng);
    }

    if (visitorInfo) {
      visitorInfo.hidden = false;
    }
  }

  function hideMapNotice() {
    if (mapNotice) {
      mapNotice.hidden = true;
    }
  }

  function showMapNotice(message) {
    hideMapLoading();

    if (mapNoticeText) {
      mapNoticeText.textContent = message;
    }

    if (mapNotice) {
      mapNotice.hidden = false;
    }
  }

  function hideMapLoading() {
    if (mapLoading) {
      mapLoading.hidden = true;
    }

    if (mapElement) {
      mapElement.setAttribute("aria-busy", "false");
    }
  }

  function showMapLoading() {
    if (mapLoading) {
      mapLoading.textContent = "正在获取访问者位置…";
      mapLoading.hidden = false;
    }

    if (mapElement) {
      mapElement.hidden = false;
      mapElement.setAttribute("aria-busy", "true");
    }

    if (mapFallback) {
      mapFallback.hidden = true;
    }

    hideMapNotice();
  }

  function showMapFallback(title, message, canRetry, readout) {
    hideMapLoading();

    if (mapFallbackTitle) {
      mapFallbackTitle.textContent = title;
    }

    if (mapFallbackText) {
      mapFallbackText.textContent = message;
    }

    if (locationRetry) {
      locationRetry.hidden = !canRetry;
    }

    if (mapFallback) {
      mapFallback.hidden = false;
    }

    if (mapElement) {
      mapElement.hidden = true;
      mapElement.setAttribute("aria-busy", "false");
    }

    if (mapNotice) {
      mapNotice.hidden = true;
    }

    if (mapReadout) {
      mapReadout.textContent = readout || "定位失败";
    }
  }

  function buildVisitorPopup(location) {
    var article = document.createElement("article");
    var eyebrow = document.createElement("p");
    var title = document.createElement("h3");
    var description = document.createElement("p");
    var ipLine = document.createElement("p");
    var coordinates = document.createElement("p");

    article.className = "place-popup visitor-popup";

    eyebrow.className = "place-popup__eyebrow";
    eyebrow.textContent = "Visitor location";

    title.className = "place-popup__title";
    title.textContent = "你的大致位置";

    description.className = "place-popup__desc";
    description.textContent = location.label;

    ipLine.className = "visitor-popup__ip";
    ipLine.textContent = "IP " + location.ip;

    coordinates.className = "place-popup__coords";
    coordinates.textContent = formatCoordinates(location.lat, location.lng);

    article.appendChild(eyebrow);
    article.appendChild(title);
    article.appendChild(description);
    article.appendChild(ipLine);
    article.appendChild(coordinates);

    return article;
  }

  function loadTiles() {
    if (!leafletMap) {
      return;
    }

    hideMapNotice();
    window.clearTimeout(loadingTimer);
    window.clearTimeout(noticeTimer);
    tileErrors = 0;
    anyTileLoaded = false;

    if (mapLoading) {
      mapLoading.textContent = "正在载入地图…";
      mapLoading.hidden = false;
    }

    if (mapElement) {
      mapElement.setAttribute("aria-busy", "true");
    }

    if (tileLayer) {
      leafletMap.removeLayer(tileLayer);
    }

    tileLayer = window.L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
      }
    );

    tileLayer.on("tileload", function () {
      anyTileLoaded = true;
      window.clearTimeout(loadingTimer);
      window.clearTimeout(noticeTimer);
      hideMapLoading();
      hideMapNotice();
    });

    tileLayer.on("tileerror", function () {
      tileErrors += 1;

      if (!anyTileLoaded && tileErrors >= 3) {
        showMapNotice(
          "地图底图暂时没有加载出来。你的位置标记仍然可用，也可以稍后重试。"
        );
      }
    });

    tileLayer.addTo(leafletMap);

    loadingTimer = window.setTimeout(function () {
      hideMapLoading();

      if (!anyTileLoaded) {
        showMapNotice(
          "地图底图加载得有点慢，可能暂时不可用。你的位置标记和下方信息仍然可以查看。"
        );
      }
    }, 10000);

    noticeTimer = window.setTimeout(function () {
      if (!anyTileLoaded) {
        showMapNotice(
          "地图底图暂时没有响应。你仍然可以查看位置标记与下方信息，或者稍后重试。"
        );
      }
    }, 16000);
  }

  function initializeVisitorMap(location) {
    if (!mapElement) {
      return;
    }

    if (!window.L || typeof window.L.map !== "function") {
      showMapFallback(
        "地图组件没有加载出来",
        "页面其他内容不受影响。IP 信息已显示在下方，你仍然可以查看。",
        false,
        "地图不可用"
      );
      return;
    }

    try {
      var L = window.L;

      hideMapNotice();
      showMapLoading();

      if (mapReadout) {
        mapReadout.textContent = location.ip;
      }

      leafletMap = L.map(mapElement, {
        center: [location.lat, location.lng],
        zoom: 9,
        minZoom: 2,
        maxZoom: 18,
        zoomSnap: 0.25,
        zoomControl: false,
        scrollWheelZoom: false,
        worldCopyJump: true,
        keyboard: true
      });

      mapElement.setAttribute("tabindex", "0");
      mapElement.setAttribute(
        "aria-label",
        "访问者 IP 大致位置地图。可使用加号、减号按钮或双指缩放。"
      );
      mapElement.setAttribute("aria-busy", "true");

      leafletMap.attributionControl.setPrefix(
        '<a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>'
      );

      L.control
        .zoom({
          position: "topright",
          zoomInTitle: "放大地图",
          zoomOutTitle: "缩小地图"
        })
        .addTo(leafletMap);

      L.control
        .scale({
          position: "bottomleft",
          imperial: false,
          maxWidth: 100
        })
        .addTo(leafletMap);

      Array.prototype.forEach.call(
        mapElement.querySelectorAll(".leaflet-control-zoom a"),
        function (control, index) {
          control.setAttribute(
            "aria-label",
            index === 0 ? "放大地图" : "缩小地图"
          );
        }
      );

      var markerIcon = L.divIcon({
        className: "place-marker",
        html:
          '<span class="place-marker__pin"><span class="place-marker__dot"></span></span>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -16],
        tooltipAnchor: [0, -16]
      });

      var marker = L.marker([location.lat, location.lng], {
        icon: markerIcon,
        title: "你的大致位置",
        alt: "你的大致位置",
        keyboard: true,
        riseOnHover: true
      });

      marker.addTo(leafletMap);

      var tooltip = document.createElement("span");
      tooltip.textContent = "IP " + location.ip;

      marker.bindTooltip(tooltip, {
        permanent: true,
        direction: "top",
        offset: [0, -15],
        opacity: 1,
        className: "visitor-tooltip"
      });

      marker.bindPopup(buildVisitorPopup(location), {
        className: "place-popup-wrap",
        maxWidth: 300,
        minWidth: 220,
        autoPanPadding: [24, 24]
      });

      var resizeTimer = null;
      window.addEventListener("resize", function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          if (leafletMap) {
            leafletMap.invalidateSize({ pan: false });
          }
        }, 160);
      });

      window.requestAnimationFrame(function () {
        if (leafletMap) {
          leafletMap.invalidateSize({ pan: false });
        }
      });

      loadTiles();
    } catch (error) {
      if (window.console && typeof window.console.error === "function") {
        window.console.error("Map initialization failed:", error);
      }

      if (leafletMap) {
        try {
          leafletMap.remove();
        } catch (removeError) {
          // Safe fallback even if Leaflet is already partially torn down.
        }
        leafletMap = null;
      }

      showMapFallback(
        "地图组件没有加载出来",
        "页面其他内容不受影响。IP 信息已显示在下方，你仍然可以查看。",
        false,
        "地图不可用"
      );
    }
  }

  function ensureVisitorMap() {
    if (!mapElement) {
      return;
    }

    if (leafletMap) {
      window.requestAnimationFrame(function () {
        leafletMap.invalidateSize({ pan: false });
      });
      return;
    }

    if (locationState === "loading") {
      return;
    }

    if (locationState === "error") {
      showMapFallback(
        "暂时无法获取位置",
        "IP 定位服务没有响应。页面其他内容不受影响，可以稍后重试。",
        true,
        "定位失败"
      );
      return;
    }

    if (visitorLocation) {
      initializeVisitorMap(visitorLocation);
      return;
    }

    locationState = "loading";
    showMapLoading();

    if (mapReadout) {
      mapReadout.textContent = "正在获取 IP…";
    }

    getVisitorLocation()
      .then(function (location) {
        visitorLocation = location;
        locationState = "ready";
        updateVisitorInfo(location);

        if (currentViewId === "map") {
          initializeVisitorMap(location);
        }
      })
      .catch(function (error) {
        locationState = "error";

        if (window.console && typeof window.console.warn === "function") {
          window.console.warn("IP location lookup failed:", error);
        }

        if (currentViewId === "map") {
          showMapFallback(
            "暂时无法获取位置",
            "IP 定位服务没有响应。页面其他内容不受影响，可以稍后重试。",
            true,
            "定位失败"
          );
        }
      });
  }

  if (locationRetry) {
    locationRetry.addEventListener("click", function () {
      if (leafletMap) {
        try {
          leafletMap.remove();
        } catch (error) {
          // The map may already be gone; continue with a fresh attempt.
        }
      }

      leafletMap = null;
      tileLayer = null;
      visitorLocation = null;
      locationState = "idle";

      if (mapFallback) {
        mapFallback.hidden = true;
      }

      if (mapElement) {
        mapElement.hidden = false;
      }

      ensureVisitorMap();
    });
  }

  if (tileRetry) {
    tileRetry.addEventListener("click", function () {
      loadTiles();
    });
  }

  /* -----------------------------------------------------------------------
   * Start
   * --------------------------------------------------------------------- */
  var initialView = viewIdFromHash();

  if (window.location.hash && window.location.hash !== "#" + initialView) {
    window.history.replaceState({ view: initialView }, "", "#" + initialView);
  }

  setActiveView(initialView, { scroll: false, focus: false });
})();
