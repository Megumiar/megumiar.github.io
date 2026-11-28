/*
 * AnythingBecomeZelo's Room — page interactions
 * 1) navigation highlighting
 * 2) avatar fallback
 * 3) Leaflet sample map + place list
 *
 * No build step and no framework required.
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function prefersReducedMotion() {
    return reduceMotion.matches;
  }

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
   * Navigation highlighting
   * --------------------------------------------------------------------- */
  var navList = document.querySelector(".nav-list");
  var navLinks = navList
    ? Array.prototype.slice.call(navList.querySelectorAll('a[href^="#"]'))
    : [];
  var sections = Array.prototype.slice.call(
    document.querySelectorAll("main section[id]")
  );
  var activeSectionId = "";
  var navTicking = false;

  function setActiveSection(id) {
    if (!id || id === activeSectionId) {
      return;
    }

    activeSectionId = id;
    var activeLink = null;

    navLinks.forEach(function (link) {
      var isCurrent = link.getAttribute("href") === "#" + id;
      link.classList.toggle("active", isCurrent);

      if (isCurrent) {
        link.setAttribute("aria-current", "location");
        activeLink = link;
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (
      activeLink &&
      navList &&
      window.matchMedia("(max-width: 900px)").matches &&
      navList.scrollWidth > navList.clientWidth
    ) {
      var targetLeft =
        activeLink.offsetLeft - (navList.clientWidth - activeLink.offsetWidth) / 2;

      navList.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: prefersReducedMotion() ? "auto" : "smooth"
      });
    }
  }

  function updateActiveSection() {
    navTicking = false;

    if (!sections.length) {
      return;
    }

    var probe = Math.min(window.innerHeight * 0.36, 340);
    var currentId = sections[0].id;
    var i;

    for (i = 0; i < sections.length; i += 1) {
      if (sections[i].getBoundingClientRect().top <= probe) {
        currentId = sections[i].id;
      }
    }

    var atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 8;

    if (atBottom) {
      currentId = sections[sections.length - 1].id;
    }

    setActiveSection(currentId);
  }

  function requestNavUpdate() {
    if (navTicking) {
      return;
    }

    navTicking = true;
    window.requestAnimationFrame(updateActiveSection);
  }

  if (sections.length && navLinks.length) {
    window.addEventListener("scroll", requestNavUpdate, { passive: true });
    window.addEventListener("resize", requestNavUpdate);
    updateActiveSection();
  }

  /* -----------------------------------------------------------------------
   * Sample places
   * --------------------------------------------------------------------- */
  var placeList = document.querySelector("[data-place-list]");
  var placeCount = document.querySelector("[data-place-count]");
  var placesEmpty = document.querySelector("[data-places-empty]");
  var mapElement = document.getElementById("map");
  var mapLoading = document.querySelector("[data-map-loading]");
  var mapFallback = document.querySelector("[data-map-fallback]");
  var mapNotice = document.querySelector("[data-map-notice]");
  var mapNoticeText = document.querySelector("[data-map-notice-text]");
  var mapRetry = document.querySelector("[data-map-retry]");
  var mapReadout = document.querySelector("[data-map-readout]");
  var mapHelp = document.querySelector(".map-help");

  function normalizePlaces(rawPlaces) {
    if (!Array.isArray(rawPlaces)) {
      return [];
    }

    return rawPlaces.reduce(function (result, item) {
      if (!item || typeof item !== "object") {
        return result;
      }

      var name = typeof item.name === "string" ? item.name.trim() : "";
      var category =
        typeof item.category === "string" && item.category.trim()
          ? item.category.trim()
          : "未分类";
      var description =
        typeof item.description === "string" ? item.description.trim() : "";
      var lat = Number(item.lat);
      var lng = Number(item.lng);

      if (
        !name ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return result;
      }

      result.push({
        name: name,
        category: category,
        description: description,
        lat: lat,
        lng: lng
      });

      return result;
    }, []);
  }

  var places = normalizePlaces(window.SAMPLE_PLACES);
  var mapController = null;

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

  function renderPlaceList() {
    if (!placeList) {
      return;
    }

    placeList.textContent = "";

    if (placeCount) {
      placeCount.textContent = String(places.length);
    }

    placeList.setAttribute(
      "aria-label",
      "示例地点列表，共 " + places.length + " 处"
    );

    if (!places.length) {
      if (placesEmpty) {
        placesEmpty.hidden = false;
      }
      return;
    }

    if (placesEmpty) {
      placesEmpty.hidden = true;
    }

    var fragment = document.createDocumentFragment();

    places.forEach(function (place, index) {
      var item = document.createElement("li");
      var button = document.createElement("button");
      var top = document.createElement("span");
      var category = document.createElement("span");
      var coordinates = document.createElement("span");
      var name = document.createElement("span");
      var description = document.createElement("span");
      var open = document.createElement("span");
      var openLabel = document.createElement("span");
      var openMark = document.createElement("span");

      button.type = "button";
      button.className = "place-card";
      button.setAttribute("data-place-index", String(index));
      button.setAttribute("aria-controls", "map");
      button.setAttribute(
        "aria-label",
        place.name + "，" + place.category + "。在地图上定位并打开详情"
      );

      top.className = "place-card-top";

      category.className = "place-category";
      category.textContent = place.category;

      coordinates.className = "place-coords";
      coordinates.textContent = formatCoordinates(place.lat, place.lng);

      name.className = "place-name";
      name.textContent = place.name;

      description.className = "place-desc";
      description.textContent = place.description;

      open.className = "place-open";
      openLabel.textContent = "在地图上查看";
      openMark.className = "place-open-mark";
      openMark.setAttribute("aria-hidden", "true");
      openMark.textContent = "↗";

      top.appendChild(category);
      top.appendChild(coordinates);
      open.appendChild(openLabel);
      open.appendChild(openMark);

      button.appendChild(top);
      button.appendChild(name);
      button.appendChild(description);
      button.appendChild(open);
      item.appendChild(button);
      fragment.appendChild(item);
    });

    placeList.appendChild(fragment);
  }

  function setPlaceCardsDisabled(disabled) {
    if (!placeList) {
      return;
    }

    Array.prototype.forEach.call(
      placeList.querySelectorAll(".place-card"),
      function (button) {
        var openLabel = button.querySelector(".place-open span");
        button.disabled = disabled;

        if (disabled) {
          button.title = "地图组件当前不可用，地点文字仍可阅读";
          if (openLabel) {
            openLabel.textContent = "地图暂不可用";
          }
        } else {
          button.removeAttribute("title");
          if (openLabel) {
            openLabel.textContent = "在地图上查看";
          }
        }
      }
    );
  }

  function showMapFallback() {
    if (mapLoading) {
      mapLoading.hidden = true;
    }

    if (mapNotice) {
      mapNotice.hidden = true;
    }

    if (mapFallback) {
      mapFallback.hidden = false;
    }

    if (mapElement) {
      mapElement.hidden = true;
    }

    if (mapHelp) {
      mapHelp.hidden = true;
    }

    if (mapReadout) {
      mapReadout.textContent = "地图不可用";
    }

    setPlaceCardsDisabled(true);
  }

  function createPopupContent(place) {
    var article = document.createElement("article");
    var eyebrow = document.createElement("p");
    var title = document.createElement("h3");
    var description = document.createElement("p");
    var coordinates = document.createElement("p");

    article.className = "place-popup";

    eyebrow.className = "place-popup__eyebrow";
    eyebrow.textContent = place.category + " · sample";

    title.className = "place-popup__title";
    title.textContent = place.name;

    description.className = "place-popup__desc";
    description.textContent = place.description;

    coordinates.className = "place-popup__coords";
    coordinates.textContent = formatCoordinates(place.lat, place.lng);

    article.appendChild(eyebrow);
    article.appendChild(title);
    if (place.description) {
      article.appendChild(description);
    }
    article.appendChild(coordinates);

    return article;
  }

  function initializeMap() {
    if (!mapElement) {
      return null;
    }

    if (!window.L || typeof window.L.map !== "function") {
      showMapFallback();
      return null;
    }

    var L = window.L;
    var map;
    var markers = [];
    var cards = placeList
      ? Array.prototype.slice.call(placeList.querySelectorAll(".place-card"))
      : [];
    var activeIndex = -1;
    var focusToken = 0;
    var tileLayer = null;
    var tileErrors = 0;
    var anyTileLoaded = false;
    var loadingTimer = null;
    var noticeTimer = null;
    var noticeShown = false;

    function setActivePlace(index) {
      var place = places[index];

      if (!place) {
        return;
      }

      if (activeIndex >= 0) {
        var previousMarker = markers[activeIndex];
        if (previousMarker && previousMarker.getElement()) {
          previousMarker.getElement().classList.remove("is-active");
        }

        if (cards[activeIndex]) {
          cards[activeIndex].classList.remove("is-active");
        }
      }

      activeIndex = index;

      if (markers[index] && markers[index].getElement()) {
        markers[index].getElement().classList.add("is-active");
      }

      if (cards[index]) {
        cards[index].classList.add("is-active");
      }

      if (mapReadout) {
        mapReadout.textContent = formatCoordinates(place.lat, place.lng);
      }
    }

    function hideLoading() {
      if (mapLoading) {
        mapLoading.hidden = true;
      }
      if (mapElement) {
        mapElement.setAttribute("aria-busy", "false");
      }
    }

    function showNotice(message) {
      if (noticeShown) {
        return;
      }

      noticeShown = true;
      hideLoading();

      if (mapNoticeText && message) {
        mapNoticeText.textContent = message;
      }

      if (mapNotice) {
        mapNotice.hidden = false;
      }
    }

    function resetNotice() {
      noticeShown = false;
      if (mapNotice) {
        mapNotice.hidden = true;
      }
    }

    function loadTiles() {
      resetNotice();
      window.clearTimeout(loadingTimer);
      window.clearTimeout(noticeTimer);
      tileErrors = 0;
      anyTileLoaded = false;

      if (mapLoading) {
        mapLoading.hidden = false;
      }

      if (mapElement) {
        mapElement.setAttribute("aria-busy", "true");
      }

      if (tileLayer) {
        map.removeLayer(tileLayer);
      }

      tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
      });

      tileLayer.on("tileload", function () {
        anyTileLoaded = true;
        window.clearTimeout(loadingTimer);
        window.clearTimeout(noticeTimer);
        hideLoading();
        resetNotice();
      });

      tileLayer.on("tileerror", function () {
        tileErrors += 1;

        if (!anyTileLoaded && tileErrors >= 3) {
          showNotice(
            "地图底图暂时没有加载出来。地点标记和下方列表仍然可用，也可以稍后重试。"
          );
        }
      });

      tileLayer.addTo(map);

      loadingTimer = window.setTimeout(function () {
        hideLoading();

        if (!anyTileLoaded) {
          showNotice(
            "地图底图加载得有点慢，可能暂时不可用。地点标记和下方列表仍然可以浏览。"
          );
        }
      }, 10000);

      noticeTimer = window.setTimeout(function () {
        if (!anyTileLoaded) {
          showNotice(
            "地图底图暂时没有响应。你仍然可以查看地点标记和下方列表，或者稍后重试。"
          );
        }
      }, 16000);
    }

    function focusPlace(index) {
      var place = places[index];
      var marker = markers[index];

      if (!place || !marker) {
        return;
      }

      setActivePlace(index);

      var mapRect = mapElement.getBoundingClientRect();
      var headerClearance = window.matchMedia("(max-width: 900px)").matches
        ? 96
        : 24;

      if (
        mapRect.top < headerClearance ||
        mapRect.bottom > window.innerHeight
      ) {
        mapElement.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "center"
        });
      }

      var token = (focusToken += 1);
      var opened = false;
      var target = L.latLng(place.lat, place.lng);

      function openPopup() {
        if (token !== focusToken || opened) {
          return;
        }

        opened = true;
        marker.openPopup();
      }

      if (map.getZoom() >= 6 && map.getBounds().contains(target)) {
        marker.openPopup();
        map.panTo(target, { animate: !prefersReducedMotion() });
        return;
      }

      map.once("moveend", openPopup);
      map.flyTo(target, Math.max(map.getZoom(), 7), {
        duration: prefersReducedMotion() ? 0 : 0.8
      });
      window.setTimeout(openPopup, 1200);
    }

    try {
      map = L.map(mapElement, {
        center: [28, 105],
        zoom: 3,
        minZoom: 0,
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
        "示例地点地图。可使用加号、减号按钮或双指缩放，点击标记查看地点详情。"
      );
      mapElement.setAttribute("aria-busy", "true");

      map.attributionControl.setPrefix(
        '<a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>'
      );

      L.control
        .zoom({
          position: "topright",
          zoomInTitle: "放大地图",
          zoomOutTitle: "缩小地图"
        })
        .addTo(map);

      L.control
        .scale({
          position: "bottomleft",
          imperial: false,
          maxWidth: 100
        })
        .addTo(map);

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

      markers = places.map(function (place, index) {
        var marker = L.marker([place.lat, place.lng], {
          icon: markerIcon,
          title: place.name,
          alt: place.name,
          keyboard: true,
          riseOnHover: true
        });

        marker.addTo(map);

        var tooltip = document.createElement("span");
        tooltip.textContent = place.name;

        marker.bindTooltip(tooltip, {
          direction: "top",
          offset: [0, -13],
          opacity: 1,
          className: "place-tooltip"
        });

        marker.bindPopup(createPopupContent(place), {
          className: "place-popup-wrap",
          maxWidth: 300,
          minWidth: 210,
          autoPanPadding: [24, 24]
        });

        marker.on("popupopen", function () {
          setActivePlace(index);
        });

        return marker;
      });

      if (markers.length > 1) {
        var bounds = L.latLngBounds(
          places.map(function (place) {
            return [place.lat, place.lng];
          })
        );

        map.fitBounds(bounds, {
          padding: [34, 34],
          maxZoom: 5
        });
      } else if (markers.length === 1) {
        map.setView([places[0].lat, places[0].lng], 6);
      }

      if (mapReadout) {
        mapReadout.textContent = places.length
          ? places.length + " 处示例地点 · 点击标记"
          : "暂无示例地点";
      }

      loadTiles();

      if (mapRetry) {
        mapRetry.addEventListener("click", function () {
          loadTiles();
        });
      }

      var resizeTimer = null;
      window.addEventListener("resize", function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          map.invalidateSize({ pan: false });
        }, 160);
      });

      window.requestAnimationFrame(function () {
        map.invalidateSize({ pan: false });
      });

      return {
        focus: focusPlace
      };
    } catch (error) {
      if (window.console && typeof window.console.error === "function") {
        window.console.error("Map initialization failed:", error);
      }

      if (map) {
        try {
          map.remove();
        } catch (removeError) {
          // The fallback below is still safe if Leaflet is already half torn down.
        }
      }

      showMapFallback();
      return null;
    }
  }

  renderPlaceList();
  mapController = initializeMap();

  if (placeList) {
    placeList.addEventListener("click", function (event) {
      var target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      var button = target.closest("[data-place-index]");

      if (
        !button ||
        button.disabled ||
        !mapController ||
        typeof mapController.focus !== "function"
      ) {
        return;
      }

      var index = Number(button.getAttribute("data-place-index"));

      if (Number.isInteger(index)) {
        mapController.focus(index);
      }
    });
  }
})();
