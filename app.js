/* ==========================================================================
   WebGIS Interaktif Nagari Simpang Utara (Kec. Simpang Alahan Mati)
   Kabupaten Pasaman, Sumatera Barat
   ========================================================================== */

(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // Konfigurasi Kategori & Peta Tematik
  // --------------------------------------------------------------------------
  const CATEGORIES = {
    pemerintahan: {
      label: "Pemerintahan",
      color: "#08776D",
      svg: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/><path d="M9 10h.01"/><path d="M15 10h.01"/></svg>`
    },
    pendidikan: {
      label: "Pendidikan",
      color: "#235AA6",
      svg: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`
    },
    kesehatan: {
      label: "Kesehatan",
      color: "#B63752",
      svg: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`
    },
    ibadah: {
      label: "Ibadah",
      color: "#754AA3",
      svg: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-2.5 2-4 4.3-4 6.5V21h8V9.5C16 7.3 14.5 5 12 3z"/><path d="M4 21V12l4-2"/><path d="M20 21V12l-4-2"/><path d="M2 21h20"/></svg>`
    },
    ekonomi: {
      label: "Ekonomi & Tani",
      color: "#9E551C",
      svg: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>`
    },
    wisata: {
      label: "Wisata & Geografi",
      color: "#12667B",
      svg: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`
    }
  };

  const THEMATIC_METRICS = {
    administrasi: { label: "Batas Nagari · BIG", unit: "BIG", desc: "Garis utuh: batas berstatus definitif di BIG. Garis putus-putus: indikatif." },
    penduduk: { label: "Penduduk · Semester I 2026", unit: "jiwa", prop: "penduduk", desc: "BPS Pasaman, edisi 2026, Tabel 3.3; data Dukcapil semester I 2026.", palette: ["#DDF0E6", "#A7D9BF", "#5BAE87", "#2B7D59", "#154E36"] },
    penduduk_2025: { label: "Penduduk · 2025", unit: "jiwa", prop: "penduduk_2025", desc: "BPS Pasaman, edisi 2026, Tabel 3.1; data Dukcapil tahun 2025.", palette: ["#DCECF5", "#A4CDE3", "#5C9EC4", "#2B6E96", "#164866"] }
  };

  // --------------------------------------------------------------------------
  // State Aplikasi
  // --------------------------------------------------------------------------
  const state = {
    data: { jorong: null, nagari: null, lokasi: null, jaringan: null },
    scope: "utara", // "utara" | "kecamatan"
    activeCategory: "all",
    searchQuery: "",
    showUnlocated: false,
    selectedRegionName: null, // filter POI by jorong or nagari if chosen
    selectedPoiId: null,
    selectedPolygonId: null,
    thematicMetric: "administrasi",
    polygonOpacity: 0.43,
    basemap: "jalan",
    layersVisible: {
      nagari: true,
      poi: true,
      labels: true,
      network: true
    },
    measuring: false,
    measurePoints: []
  };

  // Leaflet references
  let map;
  let basemapLayers = {};
  let nagariLayerGroup;
  let networkLayerGroup;
  let labelLayerGroup;
  let poiLayerGroup;
  let customLayerGroup;
  let measureLayerGroup;
  let poiMarkersById = new Map();
  let polygonLayersById = new Map();
  let toastTimer = null;

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);

  function formatNumber(val, decimals = 0) {
    return Number(val).toLocaleString("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function showToast(msg) {
    const toast = $("toast-notification");
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatLatLon(lat, lon) {
    const latDir = lat >= 0 ? "LU" : "LS";
    const lonDir = lon >= 0 ? "BT" : "BB";
    return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lon).toFixed(5)}° ${lonDir}`;
  }

  function getChoroplethColor(value, minVal, maxVal, palette) {
    if (!palette) return "#1F6F52";
    if (maxVal <= minVal) return palette[2];
    const ratio = Math.max(0, Math.min(1, (value - minVal) / (maxVal - minVal)));
    const idx = Math.min(palette.length - 1, Math.floor(ratio * palette.length));
    return palette[idx];
  }

  function getPopupOptions(maxWidth = 300) {
    const isMobile = window.innerWidth <= 820;
    return {
      maxWidth,
      autoPanPaddingTopLeft: isMobile ? [12, 70] : [20, 106],
      autoPanPaddingBottomRight: isMobile ? [12, 56] : [20, 36]
    };
  }

  // --------------------------------------------------------------------------
  // Load Datasets (instant window.SIMPATI_SPATIAL_DATA with fetch fallback)
  // --------------------------------------------------------------------------
  async function loadAllData() {
    if (
      window.SIMPATI_SPATIAL_DATA &&
      window.SIMPATI_SPATIAL_DATA.jorong &&
      window.SIMPATI_SPATIAL_DATA.nagari &&
      window.SIMPATI_SPATIAL_DATA.lokasi &&
      window.SIMPATI_SPATIAL_DATA.jaringan
    ) {
      state.data = {
        jorong: window.SIMPATI_SPATIAL_DATA.jorong,
        nagari: window.SIMPATI_SPATIAL_DATA.nagari,
        lokasi: window.SIMPATI_SPATIAL_DATA.lokasi,
        jaringan: window.SIMPATI_SPATIAL_DATA.jaringan
      };
      return;
    }

    async function loadGeo(path, fallbackKey) {
      try {
        const res = await fetch(path);
        if (!res.ok) throw new Error("HTTP " + res.status);
        return await res.json();
      } catch (_err) {
        if (window.SIMPATI_SPATIAL_DATA && window.SIMPATI_SPATIAL_DATA[fallbackKey]) {
          return window.SIMPATI_SPATIAL_DATA[fallbackKey];
        }
        throw new Error("Data tidak dapat dimuat: " + path);
      }
    }

    const [jorong, nagari, lokasi, jaringan] = await Promise.all([
      loadGeo("data/batas-jorong-simpang-utara.geojson", "jorong"),
      loadGeo("data/batas-nagari-kecamatan.geojson", "nagari"),
      loadGeo("data/lokasi-penting.geojson", "lokasi"),
      loadGeo("data/jaringan-geografi.geojson", "jaringan")
    ]);

    state.data = { jorong, nagari, lokasi, jaringan };
  }

  // --------------------------------------------------------------------------
  // Local Cartographic Canvas Grid Layer (Never Blank / Offline Fallback)
  // --------------------------------------------------------------------------
  function createLocalCartoGridLayer(zIndex = 0) {
    const LocalGrid = L.GridLayer.extend({
      createTile: function (coords) {
        const tile = document.createElement("canvas");
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext("2d");

        // Warm cartographic parchment base
        ctx.fillStyle = "#F4EFE4";
        ctx.fillRect(0, 0, size.x, size.y);

        // Subtle minor grid
        ctx.strokeStyle = "rgba(130, 122, 102, 0.14)";
        ctx.lineWidth = 1;
        const step = 64;
        for (let i = step; i < size.x; i += step) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, size.y);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(size.x, i);
          ctx.stroke();
        }

        // Tile major border
        ctx.strokeStyle = "rgba(31, 111, 82, 0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, size.x - 1, size.y - 1);

        // Subtle lat/lon center watermark
        const mapRef = this._map;
        if (mapRef) {
          const nw = mapRef.unproject([coords.x * size.x, coords.y * size.y], coords.z);
          ctx.fillStyle = "rgba(75, 86, 79, 0.42)";
          ctx.font = "10px monospace";
          ctx.fillText(`${nw.lat.toFixed(3)}°, ${nw.lng.toFixed(3)}°`, 8, 16);
        }

        return tile;
      }
    });
    return new LocalGrid({ zIndex });
  }

  // --------------------------------------------------------------------------
  // Map Initialization & Basemaps
  // --------------------------------------------------------------------------
  // Project the local OSM extract once. Draw only lines intersecting each tile.
  function createMinimalLayer() {
    const {lines,bounds} = window.ATLAS_LINES;
    const project = point => L.CRS.EPSG3857.latLngToPoint(L.latLng(point), 0);
    const extent = L.bounds(project([bounds.maxlat,bounds.minlon]), project([bounds.minlat,bounds.maxlon]));
    const paths = {};
    for (const [key,ways] of Object.entries(lines)) {
      paths[key] = ways.map(way => {
        const points = way.map(project);
        return {points, box:L.bounds(points)};
      });
    }
    const Minimal = L.GridLayer.extend({
      createTile(coords) {
        const tile = document.createElement("canvas");
        const size = this.getTileSize().x;
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        tile.width = tile.height = Math.round(size * ratio);
        const ctx = tile.getContext("2d");
        ctx.scale(tile.width/size,tile.height/size);
        ctx.fillStyle = "#f6f8f8";
        ctx.fillRect(0,0,size,size);
        const scale = 2 ** coords.z;
        const origin = coords.scaleBy(this.getTileSize());
        const box = L.bounds(origin.subtract([8,8]).divideBy(scale),origin.add([size+8,size+8]).divideBy(scale));
        if (!extent.intersects(box)) return tile;
        const start = extent.min.multiplyBy(scale).subtract(origin);
        const end = extent.max.multiplyBy(scale).subtract(origin);
        ctx.beginPath();
        ctx.rect(start.x,start.y,end.x-start.x,end.y-start.y);
        ctx.clip();
        ctx.lineJoin = ctx.lineCap = "round";
        const factor = Math.min(5, 1.32 ** (coords.z-13));
        function stroke(key, color, width) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(.65,width*factor);
          ctx.beginPath();
          for (const line of paths[key]) {
            if (!line.box.intersects(box)) continue;
            for (const [i,p] of line.points.entries()) {
              const x = p.x*scale-origin.x, y = p.y*scale-origin.y;
              if (i===0) ctx.moveTo(x,y);
              else ctx.lineTo(x,y);
            }
          }
          ctx.stroke();
        }
        stroke("stream","#a3d2e5",1.4);
        stroke("river","#77b8d7",2.6);
        if (coords.z >= 14) stroke("minor","#c9d1d4",.85);
        if (coords.z >= 12) stroke("street","#aebac0",1.2);
        stroke("main","#93a4ab",2.8);
        stroke("main","#ffffff",1.35);
        if (coords.z >= 15) stroke("street","#ffffff",.65);
        return tile;
      }
    });
    return new Minimal({
      zIndex:1, opacity:1,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL'
    });
  }


  function initMap() {
    if (typeof L === "undefined") {
      throw new Error("Library peta Leaflet gagal dimuat.");
    }

    map = L.map("map", {
      center: [0.0245, 100.1605],
      zoom: 13,
      minZoom: 11,
      maxZoom: 19,
      zoomControl: true
    });

    // Always-present local canvas grid underlay so map is never blank
    createLocalCartoGridLayer(0).addTo(map);

    const TRANSPARENT_PIXEL =
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

    let tileErrorCount = 0;
    let fallbackNotified = false;
    function attachTileFallback(tileLayer) {
      tileLayer.on("tileerror", () => {
        if (!map.hasLayer(tileLayer)) return;
        tileErrorCount += 1;
        if (tileErrorCount >= 4 && !fallbackNotified && state.basemap !== "lokal") {
          fallbackNotified = true;
          setBasemap("lokal");
          showToast("Menggunakan peta kanvas lokal (tile eksternal tidak terjangkau).");
        }
      });
      return tileLayer;
    }

    // Basemap definitions
    const osm = attachTileFallback(
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        zIndex: 1,
        errorTileUrl: TRANSPARENT_PIXEL,
        attribution: "&copy; OpenStreetMap contributors"
      })
    );

    const esriSat = L.layerGroup([
      attachTileFallback(
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 19,
            zIndex: 1,
            errorTileUrl: TRANSPARENT_PIXEL,
            attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
          }
        )
      ),
      L.tileLayer(
        "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          zIndex: 2,
          opacity: 0.85,
          errorTileUrl: TRANSPARENT_PIXEL
        }
      )
    ]);

    const topo = attachTileFallback(
      L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        maxZoom: 17,
        zIndex: 1,
        errorTileUrl: TRANSPARENT_PIXEL,
        attribution: "Map data: &copy; OpenStreetMap, SRTM | Style: &copy; OpenTopoMap (CC-BY-SA)"
      })
    );

    const localBasemap = createLocalCartoGridLayer(1);

    basemapLayers = {
      jalan: osm,
      satelit: esriSat,
      topo: topo,
      terang: window.ATLAS_LINES ? createMinimalLayer() : createLocalCartoGridLayer(1),
      lokal: localBasemap
    };

    basemapLayers[state.basemap].addTo(map);

    // Metric Scale Bar
    L.control.scale({ imperial: false, metric: true, position: "bottomleft" }).addTo(map);

    // Layer Groups (ordered bottom to top)
    nagariLayerGroup = L.layerGroup().addTo(map);
    networkLayerGroup = L.layerGroup().addTo(map);
    customLayerGroup = L.layerGroup().addTo(map);
    labelLayerGroup = L.layerGroup().addTo(map);
    poiLayerGroup = L.layerGroup().addTo(map);
    measureLayerGroup = L.layerGroup().addTo(map);

    // Live cursor coordinate + equator distance readout
    map.on("mousemove", (e) => {
      const { lat, lng } = e.latlng;
      $("cursor-coords").textContent = formatLatLon(lat, lng);
      const eqMeters = map.distance([lat, lng], [0, lng]);
      const hemi = lat >= 0 ? "Utara" : "Selatan";
      const distText =
        eqMeters >= 1000
          ? `${formatNumber(eqMeters / 1000, 2)} km`
          : `${Math.round(eqMeters)} m`;
      $("cursor-equator-dist").textContent = `${distText} ${hemi} Khatulistiwa`;
    });

    // Map click handler for distance measurement
    map.on("click", (e) => {
      if (!state.measuring) return;
      addMeasurePoint(e.latlng);
    });
  }

  function setBasemap(key) {
    if (!map || !basemapLayers[key] || state.basemap === key) return;
    map.removeLayer(basemapLayers[state.basemap]);
    state.basemap = key;
    map.getContainer().classList.toggle("minimal", key === "terang");
    basemapLayers[key].addTo(map);

    document.querySelectorAll("[data-basemap]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.basemap === key);
    });
  }

  // --------------------------------------------------------------------------
  // Render Polygons (Jorong & Nagari) + Choropleth Styling + Labels
  // --------------------------------------------------------------------------
  function getActiveCollection() {
    return state.data.nagari;
  }

  function computeMetricRange(features, metricKey) {
    const meta = THEMATIC_METRICS[metricKey];
    const vals = meta.prop ? features.map((f) => f.properties[meta.prop]).filter(Number.isFinite) : [];
    return {
      min: Math.min(...vals),
      max: Math.max(...vals),
      meta
    };
  }

  function styleForFeature(feature, rangeInfo) {
    const props = feature.properties;
    const isSelected = state.selectedPolygonId === props.id;

    let fillColor = props.color || "#1F6F52";
    if (state.thematicMetric !== "administrasi" && rangeInfo.meta.palette) {
      fillColor = "#c4d9dc";
    }

    return {
      color: isSelected ? "#142E24" : "#29465c",
      weight: isSelected ? 3.2 : 2,
      dashArray: props.status_batas === "Batas Indikatif" ? "8 6" : null,
      opacity: 0.95,
      fillColor,
      fillOpacity: isSelected
        ? Math.min(0.88, state.polygonOpacity + 0.16)
        : state.polygonOpacity
    };
  }

  function renderPolygons() {
    const rangeInfo = computeMetricRange(getActiveCollection().features, state.thematicMetric);
    if (map && nagariLayerGroup && labelLayerGroup) {
      nagariLayerGroup.clearLayers();
      labelLayerGroup.clearLayers();
      polygonLayersById.clear();
      if (state.layersVisible.nagari) {
        L.geoJSON(state.data.nagari, {
          style: (f) => styleForFeature(f, rangeInfo),
          onEachFeature: (feature, layer) => {
            const p = feature.properties;
            polygonLayersById.set(p.id, layer);
            bindPolygonInteraction(feature, layer);
            if (rangeInfo.meta.prop) {
              const value = p[rangeInfo.meta.prop];
              L.circleMarker(layer.getBounds().getCenter(), {
                radius: Math.sqrt(value / 4400) * 32, interactive: false,
                color: "#075951", weight: 2, fillColor: "#0a9486", fillOpacity: .58
              }).addTo(labelLayerGroup);
            }
            if (state.layersVisible.labels) {
              L.marker(layer.getBounds().getCenter(), { interactive: false, keyboard: false,
                icon: L.divIcon({ className: "region-map-label", iconSize: [0, 0],
                  html: `<span class="region-label-pill is-nagari">${escapeHtml(p.nama)}${rangeInfo.meta.prop ? " · " + formatNumber(p[rangeInfo.meta.prop]) : ""}</span>` })
              }).addTo(labelLayerGroup);
            }
          }
        }).addTo(nagariLayerGroup);
      }
    }
    renderLegend(rangeInfo);
    renderThematicChart(rangeInfo);
  }

  function bindPolygonInteraction(feature, layer) {
    const p = feature.properties;

    layer.bindTooltip(
      `<strong>${escapeHtml(p.nama)}</strong><br/>${escapeHtml(p.status_batas)} · BIG`,
      { sticky: true, direction: "top", opacity: 0.94 }
    );

    layer.on("mouseover", () => {
      if (state.measuring) return;
      layer.setStyle({ weight: 3.2, fillOpacity: Math.min(0.88, state.polygonOpacity + 0.16) });
      if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
        layer.bringToFront();
      }
    });

    layer.on("mouseout", () => {
      layer.setStyle(styleForFeature(feature, computeMetricRange(getActiveCollection().features, state.thematicMetric)));
    });

    layer.on("click", (e) => {
      if (state.measuring) return;
      L.DomEvent.stopPropagation(e);
      selectPolygon(feature, layer, e.latlng);
    });
  }

  function selectPolygon(feature, layer, latlng) {
    const p = feature.properties;
    if (!map) return;
    layer ||= L.geoJSON(feature);
    state.selectedPolygonId = p.id;
    renderPolygons();

    if (layer && layer.getBounds) {
      map.fitBounds(layer.getBounds(), { padding: [36, 36], maxZoom: 15 });
    }

    const popupHtml = `
      <div class="popup-card-head" style="background:${escapeHtml(p.color || "#1F6F52")}">
        <div>
          <div class="popup-cat-tag">Nagari · Kec. Simpang Alahan Mati</div>
          <h3 class="popup-title">${escapeHtml(p.nama)}</h3>
        </div>
      </div>
      <div class="popup-body">
        <div class="popup-meta-row"><span>Status batas BIG</span><strong>${escapeHtml(p.status_batas)}</strong></div>
        ${p.UUPP ? `<div class="popup-meta-row"><span>Rujukan BIG</span><strong>${escapeHtml(p.UUPP)}</strong></div>` : ""}
        <div class="popup-meta-row"><span>Penduduk · Semester I 2026</span><strong>${formatNumber(p.penduduk)} jiwa</strong></div>
        <div class="popup-meta-row"><span>Penduduk · 2025</span><strong>${formatNumber(p.penduduk_2025)} jiwa</strong></div>
        <p class="popup-source">${sourceLink(p.sumber_batas, "BIG")} · ${sourceLink(p.sumber_penduduk, "BPS Pasaman")} · Bukan peta legal</p>
      </div>
    `;

    L.popup(getPopupOptions(320))
      .setLatLng(latlng || layer.getBounds().getCenter())
      .setContent(popupHtml)
      .openOn(map);

    updateRegionInspectors(p);
  }

  function updateRegionInspectors(p) {
    const html = `
      <div class="inspector-top">
        <div>
          <span class="inspector-kicker">${escapeHtml(p.kode_wilayah)} · ${escapeHtml(p.status_batas)} (BIG)</span>
          <h3 class="inspector-title">${escapeHtml(p.nama)}</h3>
        </div>
        <button type="button" class="inspector-close" data-close-inspector>Tutup</button>
      </div>
      <div class="inspector-grid">
        <div class="inspector-stat"><span>Jiwa · Semester I 2026</span><strong>${formatNumber(p.penduduk)}</strong></div>
        <div class="inspector-stat"><span>Jiwa · 2025</span><strong>${formatNumber(p.penduduk_2025)}</strong></div>
      </div>
      <p class="inspector-desc">${sourceLink(p.sumber_batas, "Sumber batas: BIG")} · ${sourceLink(p.sumber_penduduk, "Sumber penduduk: BPS")}</p>
      <button type="button" class="inspector-btn" data-filter-region="${escapeHtml(p.nama)}">
        Lihat Semua Lokasi di ${escapeHtml(p.nama)}
      </button>
    `;

    ["region-inspector", "tematik-inspector"].forEach((id) => {
      const el = $(id);
      el.innerHTML = html;
      el.hidden = false;
    });

    document.querySelectorAll("[data-close-inspector]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedPolygonId = null;
        $("region-inspector").hidden = true;
        $("tematik-inspector").hidden = true;
        renderPolygons();
      });
    });

    document.querySelectorAll("[data-filter-region]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const regName = btn.dataset.filterRegion;
        state.selectedRegionName = regName;
        if (p.id !== "nagari-simpang-utara") {
          setScope("kecamatan");
        }
        state.activeCategory = "all";
        activateTab("tab-lokasi");
        renderCategoryChips();
        renderPoiListAndMarkers();
        showToast(`Menampilkan lokasi di ${regName}`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // Geographic Network Layer (Equator 0°, Roads, River)
  // --------------------------------------------------------------------------
  function renderNetworkLayer() {
    networkLayerGroup.clearLayers();
    if (!state.layersVisible.network || !state.data.jaringan) return;

    L.geoJSON(state.data.jaringan, {
      style: { color: "#D18F1A", weight: 3, dashArray: "10 6", opacity: 0.95 },
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        layer.bindPopup(
          `<div class="popup-body"><strong>${escapeHtml(p.nama)}</strong><p class="popup-desc" style="margin-bottom:0">${escapeHtml(p.keterangan)}</p></div>`
        );
      }
    }).addTo(networkLayerGroup);
  }

  // --------------------------------------------------------------------------
  // Legend & Choropleth Chart
  // --------------------------------------------------------------------------
  function renderLegend(rangeInfo) {
    const legend = $("map-legend");
    const activeFeatures = getActiveCollection().features;

    let itemsHtml = "";
    if (state.thematicMetric === "administrasi") {
      itemsHtml = activeFeatures
        .map(
          (f) => `
          <div class="legend-row">
            <span class="legend-swatch" style="background:${escapeHtml(f.properties.color)}"></span>
            <span>${escapeHtml(f.properties.nama)} · ${escapeHtml(f.properties.status_batas.replace("Batas ", ""))}</span>
          </div>`
        )
        .join("");
    } else {
      itemsHtml = "Luas lingkaran sebanding dengan jumlah jiwa.";
    }
    legend.innerHTML = `
      <h3 class="legend-title">${escapeHtml(rangeInfo.meta.label)}</h3>
      <div class="legend-list">${state.layersVisible.nagari ? itemsHtml : "Batas disembunyikan"}</div>
      <div id="pin-key"></div>
      <div class="legend-divider"></div>
      <div class="legend-list">
        <div class="legend-row" id="boundary-key"><span class="legend-line" style="border-top-color:#29465c"></span><span>Batas indikatif (BIG)</span></div>
        <div class="legend-row" id="equator-key">
          <span class="legend-line"></span>
          <span>Garis Khatulistiwa (0°00'00")</span>
        </div>
      </div>
    `;
    updateKey();
  }

  function renderThematicChart(rangeInfo) {
    const chartEl = $("thematic-chart");
    const meta = rangeInfo.meta;
    const features = [...getActiveCollection().features].sort(
      (a, b) => Number(b.properties[meta.prop] || 0) - Number(a.properties[meta.prop] || 0)
    );

    $("chart-title").textContent =
      meta.prop ? "Perbandingan Penduduk 4 Nagari" : "Daftar 4 Nagari";
    $("chart-unit-badge").textContent = meta.unit;
    $("thematic-mode-desc").textContent = meta.desc;

    const maxVal = Math.max(...features.map((f) => Number(f.properties[meta.prop] || 0)), 1);

    chartEl.innerHTML = features
      .map((f) => {
        const p = f.properties;
        const val = meta.prop ? p[meta.prop] : null;
        const pct = Math.round((val / maxVal) * 100);
        const barColor =
          state.thematicMetric === "administrasi"
            ? p.color
            : getChoroplethColor(val, rangeInfo.min, rangeInfo.max, meta.palette);
        const isActive = state.selectedPolygonId === p.id ? "is-active" : "";

        return `
          <button type="button" class="chart-row ${isActive}" data-chart-poly="${escapeHtml(p.id)}">
            <div class="chart-row-top">
              <span class="chart-row-name">${escapeHtml(p.nama)}</span>
              <span class="chart-row-val">${meta.prop ? `${formatNumber(val)} jiwa` : escapeHtml(p.status_batas.replace("Batas ", ""))}</span>
            </div>
            ${meta.prop ? `<div class="chart-bar-track"><div class="chart-bar-fill" style="width:${pct}%;background:${escapeHtml(barColor)}"></div></div>` : ""}
          </button>`;
      })
      .join("");

    chartEl.querySelectorAll("[data-chart-poly]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const polyId = btn.dataset.chartPoly;
        const feat = getActiveCollection().features.find((f) => f.properties.id === polyId);
        const layer = polygonLayersById.get(polyId);
        if (feat) selectPolygon(feat, layer);
      });
    });
  }

  // --------------------------------------------------------------------------
  // POIs: Filter, Markers, Popups, List
  // --------------------------------------------------------------------------
  function hasSourcedPoint(feature) {
    const p = feature.properties;
    const [lon, lat] = feature.geometry?.coordinates || [];
    return ["sumber_publik", "sumber_registri"].includes(p.status_koordinat) && feature.geometry?.type === "Point" &&
      Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 90 &&
      p.lat === lat && p.lon === lon && /^https:\/\//.test(p.sumber_koordinat || "");
  }

  function locationStatus(f) {
    if (hasSourcedPoint(f)) return [f.properties.status_koordinat === "sumber_registri" ? "Titik registri" : "Pin publik", "is-sourced"];
    if (f.properties.status_koordinat === "bukan_titik") return ["Garis, bukan pin", "is-pending"];
    if (f.properties.status_koordinat === "konflik") return ["Perlu cek ulang", "is-conflict"];
    return ["Belum ada koordinat", "is-pending"];
  }

  let gpsPoint = null;
  let gpsMarker;
  function distanceTo(p) { return gpsPoint.distanceTo([p.lat, p.lon]); }

  function normalizeSearch(value) {
    return value.toLowerCase().replace(/\bsdn\b|\bsekolah dasar negeri\b|\bsd negeri\b/g,"sd")
      .replace(/\bmesjid\b/g,"masjid").replace(/\b0+(?=\d)/g,"").replace(/[^a-z0-9]+/g," ").trim();
  }

  function nearWord(a,b) {
    if (a.length < 5 || Math.abs(a.length-b.length)>1) return false;
    let i=0;
    while (i<a.length && a[i]===b[i]) i++;
    return a.slice(i+Number(a.length>=b.length))===b.slice(i+Number(b.length>=a.length));
  }

  function updateKey() {
    if (!$("pin-key")) return;
    const cats = new Set(getFilteredPois().filter(hasSourcedPoint).map(f=>f.properties.kategori));
    $("pin-key").innerHTML = state.layersVisible.poi ? [...cats].map(k =>
      `<div class="legend-row"><span style="color:${CATEGORIES[k].color}">${CATEGORIES[k].svg}</span>${CATEGORIES[k].label}</div>`).join("") : "";
    $("boundary-key").hidden = !state.layersVisible.nagari;
    $("equator-key").hidden = !state.layersVisible.network;
  }

  function groupPins() {
    const groups = [];
    for (const pin of poiMarkersById.values()) {
      const pt = map.project(pin.getLatLng());
      const group = map.getZoom() < 16 && groups.find(g=>g.pt.distanceTo(pt)<44);
      if (group) group.pins.push(pin);
      else groups.push({pt,pins:[pin]});
    }
    const singles = new Set(groups.filter(g=>g.pins.length===1).map(g=>g.pins[0]));
    poiLayerGroup.eachLayer(pin=>{ if (!singles.has(pin)) poiLayerGroup.removeLayer(pin); });
    singles.forEach(pin=>{ if (!poiLayerGroup.hasLayer(pin)) pin.addTo(poiLayerGroup); });
    for (const {pins} of groups) {
      if (pins.length<2) continue;
      const center = L.latLngBounds(pins.map(pin=>pin.getLatLng())).getCenter();
      L.marker(center, {
        title: pins.length+" lokasi · perbesar",
        icon:L.divIcon({className:"pin-group",iconSize:[42,42],html:String(pins.length)})
      }).on("click",()=>map.setView(center, Math.min(16,map.getZoom()+2))).addTo(poiLayerGroup);
    }
  }

  function setupTools() {
    map.on("zoomend",groupPins);
    $("mobile-sidebar-toggle").addEventListener("click",()=>{
      hideLegend();
      $("close-layer-popover").click();
      map.closePopup();
    });
    const mobile = matchMedia("(max-width: 820px)");
    const tools = document.querySelector(".floating-toolbar");
    const actions = document.querySelector(".floating-actions");
    const extras = document.createElement("div");
    extras.className = "extra-actions";
    const pop = $("layer-popover");
    pop.append(extras);
    const legend = $("map-legend");
    const toggle = $("legend-toggle");
    function hideLegend() {
      legend.classList.remove("expanded");
      toggle.setAttribute("aria-expanded","false");
    }
    function layout() {
      hideLegend();
      $("close-layer-popover").click();
      if (mobile.matches) {
        pop.insertBefore(tools,extras);
        extras.append(...[...actions.children].slice(1));
        if (innerWidth <= 820) setMobileDrawerOpen(false);
      } else {
        actions.before(tools);
        actions.append(...extras.children);
      }
      $("sidebar-panel").inert = mobile.matches && $("sidebar-panel").classList.contains("is-collapsed");
    }
    layout();
    mobile.addEventListener("change",layout);
    toggle.onclick = () => {
      $("close-layer-popover").click();
      toggle.setAttribute("aria-expanded",legend.classList.toggle("expanded"));
    };
    $("btn-layer-popover").addEventListener("click",hideLegend);
    extras.addEventListener("click",()=> $("close-layer-popover").click());
    tools.addEventListener("click",()=>{ if (mobile.matches) $("close-layer-popover").click(); });
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"){hideLegend(); $("close-layer-popover").click();}
    });
    map.on("popupopen",()=>{
      hideLegend();
      $("close-layer-popover").click();
      if(mobile.matches) setMobileDrawerOpen(false);
    });
    const local = state.data.lokasi.features.filter(f => f.properties.fokus_utama);
    const pinned = local.filter(hasSourcedPoint).length;
    $("coverage").textContent = `${pinned} dari ${local.length} entri memiliki pin · ${formatNumber(100*pinned/local.length,2)}%`;
    $("coverage-meter").value = pinned / local.length;
    if (!navigator.onLine) setBasemap("lokal");
    window.addEventListener("offline", () => { if (state.basemap !== "terang") setBasemap("lokal"); });
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").then(() => navigator.serviceWorker.ready)
        .then(() => { $("offline-note").textContent = "Peta Minimalis, Lokal, dan data dasar siap digunakan luring."; })
        .catch(() => { $("offline-note").textContent = "Penyimpanan luring tidak tersedia."; });
    }
    const filter = $("jorong-filter");
    state.data.jorong.features.forEach(({properties:p})=>filter.add(new Option(p.nama,p.nama)));
    filter.onchange = () => {
      state.selectedRegionName = filter.value || null;
      renderPoiListAndMarkers();
    };
    const btn = $("nearest");
    const info = $("gps-info");
    btn.onclick = () => {
      if (gpsPoint) {
        gpsMarker.remove();
        gpsPoint = null;
        btn.textContent = "Terdekat";
        info.textContent = "Urutan awal dipulihkan. Posisi dihapus.";
        renderPoiListAndMarkers();
        return;
      }
      if (!navigator.geolocation) { info.textContent="GPS tidak tersedia."; return; }
      info.textContent="Mencari posisi…";
      btn.disabled=true;
      navigator.geolocation.getCurrentPosition(({coords})=>{
        btn.disabled=false;
        gpsPoint=L.latLng(coords.latitude,coords.longitude);
        gpsMarker=L.circleMarker(gpsPoint,{radius:8,color:"white",fillColor:"#1263cf",fillOpacity:1})
          .bindTooltip("Posisi saya").addTo(map);
        btn.textContent="Hapus GPS";
        info.textContent="Urutan jarak lurus dari GPS · akurasi ±"+Math.round(coords.accuracy)+" m";
        renderPoiListAndMarkers();
        map.setView(gpsPoint,15);
      },()=>{
        btn.disabled=false;
        info.textContent="Posisi tidak tersedia. Periksa izin lokasi dan koneksi HTTPS.";
      },{timeout:12000});
    };
  }

  function getFilteredPois() {
    const all = state.data.lokasi ? state.data.lokasi.features : [];
    const q = normalizeSearch(state.searchQuery);

    return all.filter((f) => {
      const p = f.properties;
      if (state.scope === "utara" && !p.fokus_utama) return false;
      if (state.activeCategory !== "all" && p.kategori !== state.activeCategory) return false;
      if (state.selectedRegionName) {
        const matchJorong = p.jorong === state.selectedRegionName;
        const matchNagari = p.wilayah_nagari === state.selectedRegionName;
        if (!matchJorong && !matchNagari) return false;
      }
      if (q) {
        const hay = normalizeSearch([p.nama, p.subkategori, p.jorong, p.wilayah_nagari, p.alamat,
          p.kode_resmi, CATEGORIES[p.kategori]?.label, p.deskripsi].join(" "));
        if (!q.split(" ").every(word => hay.split(" ").some(token =>
          /^\d+$/.test(word) ? token === word : token.includes(word) || nearWord(word, token)))) return false;
      }
      return true;
    });
  }

  function createCustomMarkerIcon(catKey, isSelected, isContext) {
    const cat = CATEGORIES[catKey] || CATEGORIES.pemerintahan;
    const activeCls = isSelected ? "is-active" : "";
    const ctxCls = isContext ? "is-context" : "";

    return L.divIcon({
      className: "custom-pin-wrapper",
      iconSize: [34, 40],
      iconAnchor: [17, 38],
      popupAnchor: [0, -34],
      html: `
        <div class="map-pin ${activeCls} ${ctxCls}">
          <svg viewBox="0 0 36 44" width="34" height="40" aria-hidden="true">
            <path d="M18 2C9.7 2 3 8.7 3 17c0 10.6 15 24.5 15 24.5S33 27.6 33 17C33 8.7 26.3 2 18 2z" fill="${cat.color}" stroke="#FFFFFF" stroke-width="2.2"/>
            <circle cx="18" cy="17" r="9.5" fill="rgba(255,255,255,0.2)"/>
            ${cat.svg.replace('<svg ', '<svg x="9" y="8" color="white" ').replace('width="15" height="15"', 'width="18" height="18"')}
          </svg>
        </div>`
    });
  }

  function sourceLink(url, label) {
    return typeof url === "string" && url.startsWith("https://")
      ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>` : "";
  }

  function buildPoiPopupHtml(p) {
    const cat = CATEGORIES[p.kategori] || CATEGORIES.pemerintahan;
    const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lon}`)}`;
    return `
      <div class="popup-card-head" style="background:${cat.color}">
        <span style="display:flex;background:rgba(255,255,255,0.2);padding:7px;border-radius:8px">${cat.svg}</span>
        <div>
          <div class="popup-cat-tag">${escapeHtml(cat.label)} · ${escapeHtml(p.subkategori)}</div>
          <h3 class="popup-title">${escapeHtml(p.nama)}</h3>
        </div>
      </div>
      <div class="popup-body">
        ${p.id === "poi-13" ? '<p class="warning-note">Wilayah perlu konfirmasi. Registri mencatat Nagari Simpang.</p>' : ""}
        <div class="popup-meta-row"><span>${p.id === "poi-13" ? "Poligon indikatif" : "Wilayah"}</span><strong>${escapeHtml([p.jorong, p.wilayah_nagari].filter(Boolean).join(", ") || "Belum dikonfirmasi")}</strong></div>
        <div class="popup-meta-row"><span>Alamat</span><strong>${escapeHtml(p.alamat || "Belum terverifikasi")}</strong></div>
        ${p.kode_resmi ? `<div class="popup-meta-row"><span>Kode / Ref</span><strong>${p.sumber_kode ? sourceLink(p.sumber_kode, p.kode_resmi) : escapeHtml(p.kode_resmi)}</strong></div>` : ""}
        ${p.kontak ? `<div class="popup-meta-row"><span>Kontak</span><strong>${escapeHtml(p.kontak)}</strong></div>` : ""}
        <div class="popup-actions">
          <a class="popup-btn" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&amp;destination=${p.lat},${p.lon}">Petunjuk arah</a>
          <button class="popup-btn" data-share="${escapeHtml(p.nama)} · ${gmapsUrl}">Bagikan</button>
        </div>
        <p class="popup-desc">${escapeHtml(p.deskripsi)} ${sourceLink(p.sumber_atribut, "Sumber keterangan")}</p>
        <div class="popup-coords">Koordinat: ${formatLatLon(p.lat, p.lon)} (${p.lat}, ${p.lon})</div>
        <p class="popup-source"><a href="${escapeHtml(p.sumber_koordinat)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.nama_sumber_koordinat || "Sumber koordinat")}</a> · Belum disurvei lapangan</p>
        <div class="popup-actions">
          <button type="button" class="popup-btn" data-copy-coords="${p.lat}, ${p.lon}">Salin Koordinat</button>
          <button type="button" class="popup-btn" data-measure-from="${p.lat},${p.lon}">Ukur dari Sini</button>
          <a class="popup-btn is-full" href="${gmapsUrl}" target="_blank" rel="noopener noreferrer">Buka di Google Maps</a>
        </div>
      </div>
    `;
  }

  function renderCategoryChips() {
    const all = state.data.lokasi ? state.data.lokasi.features : [];
    const scoped = all.filter((f) => (state.scope === "utara" ? f.properties.fokus_utama : true));

    const counts = { all: scoped.length };
    Object.keys(CATEGORIES).forEach((k) => (counts[k] = 0));
    scoped.forEach((f) => {
      const k = f.properties.kategori;
      counts[k] = (counts[k] || 0) + 1;
    });

    const container = $("category-chips");
    let html = `
      <button type="button" class="cat-chip ${state.activeCategory === "all" ? "is-active" : ""}" data-cat="all">
        <span>Semua</span>
        <span class="cat-count">${scoped.filter(hasSourcedPoint).length}/${counts.all}</span>
      </button>`;

    Object.entries(CATEGORIES).forEach(([key, meta]) => {
      html += `
        <button type="button" class="cat-chip ${state.activeCategory === key ? "is-active" : ""}" data-cat="${key}">
          <span class="cat-dot" style="background:${meta.color}"></span>
          <span>${escapeHtml(meta.label)}</span>
          <span class="cat-count">${scoped.filter(f => f.properties.kategori === key && hasSourcedPoint(f)).length}/${counts[key] || 0}</span>
        </button>`;
    });

    container.innerHTML = html;
    container.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.cat === state.activeCategory);
      btn.addEventListener("click", () => {
        state.activeCategory = btn.dataset.cat;
        renderCategoryChips();
        container.querySelector(`[data-cat="${state.activeCategory}"]`).focus({preventScroll:true});
        renderPoiListAndMarkers();
      });
    });
  }

  function renderPoiListAndMarkers() {
    const matching = getFilteredPois();
    const sourced = matching.filter(hasSourcedPoint);
    if (gpsPoint) sourced.sort((a,b) => distanceTo(a.properties) - distanceTo(b.properties));
    const filtered = state.showUnlocated || state.searchQuery.trim() || state.activeCategory !== "all" || state.selectedRegionName ? [...sourced, ...matching.filter((f) => !hasSourcedPoint(f))] : sourced;
    $("poi-quality").textContent = `${sourced.length} titik bersumber · ${matching.length - sourced.length} tanpa pin`;
    if (map && poiLayerGroup) {
      poiLayerGroup.clearLayers();
      poiMarkersById.clear();

      if (state.layersVisible.poi) {
        sourced.forEach((feat) => {
          const p = feat.properties;
          const marker = L.marker([p.lat, p.lon], {
            icon: createCustomMarkerIcon(p.kategori, state.selectedPoiId === p.id, !p.fokus_utama),
            title: p.nama
          });

          marker.bindPopup(buildPoiPopupHtml(p), getPopupOptions(300));
          marker.on("click", () => {
            if (state.measuring) return;
            state.selectedPoiId = p.id;
            highlightPoiCard(p.id);
            Object.assign(marker.getPopup().options, getPopupOptions(300));
          });
          marker.on("popupopen", () => {
            bindPopupButtonHandlers();
          });


          poiMarkersById.set(p.id, marker);
        });
      }
    }

    if (map) groupPins();
    updateKey();
    $("show-unlocated").closest("label").hidden = Boolean(state.activeCategory !== "all" || state.searchQuery.trim() || state.selectedRegionName);
    $("jorong-filter").value = state.selectedRegionName?.startsWith("Jorong ") ? state.selectedRegionName : "";
    // Update header count & reset button
    const hasFilter =
      state.activeCategory !== "all" ||
      state.searchQuery.trim() !== "" ||
      state.selectedRegionName !== null;

    const regionSuffix = state.selectedRegionName ? ` di ${state.selectedRegionName}` : "";
    $("poi-count-label").textContent = `${filtered.length} hasil${regionSuffix}`;
    $("reset-filters-btn").hidden = !hasFilter;

    // Update POI list in sidebar
    const listEl = $("poi-list");
    if (filtered.length === 0) {
      listEl.innerHTML = matching.length
        ? `<li class="empty-state">Tidak ada titik bersumber untuk hasil ini. Aktifkan “Tampilkan entri tanpa titik” untuk melihat daftarnya.</li>`
        : `<li class="empty-state">Tidak ada lokasi yang cocok dengan pencarian atau filter aktif.</li>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((f) => {
        const p = f.properties;
        const cat = CATEGORIES[p.kategori] || CATEGORIES.pemerintahan;
        const selCls = state.selectedPoiId === p.id ? "is-selected" : "";
        const located = hasSourcedPoint(f);
        const [status, statusClass] = locationStatus(f);
        const tag = located ? "button" : "article";
        const attrs = located ? `type="button" data-poi-id="${escapeHtml(p.id)}"` : "";
        return `
          <li>
            <${tag} ${attrs} class="poi-card ${selCls} ${located ? "" : "is-unlocated"}">
              <span class="poi-badge-icon" style="background:${cat.color}">${cat.svg}</span>
              <div class="poi-card-body">
                <h3 class="poi-card-title">${escapeHtml(p.nama)}</h3>
                <p class="poi-card-meta">${gpsPoint && hasSourcedPoint(f) ? formatNumber(distanceTo(p)/1000,2) + " km · " : ""}${escapeHtml([p.jorong, p.subkategori].filter(Boolean).join(" · "))}</p>
                <div class="poi-card-tags">
                  <span class="poi-mini-tag ${p.fokus_utama ? "is-utara" : ""}">
                    ${p.id === "poi-13" ? "Wilayah perlu konfirmasi" : escapeHtml(p.wilayah_nagari || "Wilayah belum dikonfirmasi")}
                  </span>
                  <span class="poi-mini-tag ${statusClass}">${status}</span>
                </div>
                ${p.status_survei === "kandidat_belum_diverifikasi" ? `<p class="location-note"><strong>Kandidat survei #${p.prioritas_survei}</strong> · ${escapeHtml(p.uji_survei)}</p>` : ""}
                ${located ? "" : `<p class="location-note">${escapeHtml(p.catatan_koordinat || "Belum ada sumber yang cocok untuk lokasi ini.")} ${sourceLink(p.sumber_atribut, "Sumber keterangan")}</p>`}
              </div>
            </${tag}>
          </li>`;
      })
      .join("");

    listEl.querySelectorAll("[data-poi-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.poiId;
        focusPoiById(id);
      });
    });
  }

  function highlightPoiCard(id) {
    document.querySelectorAll(".poi-card").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.poiId === id);
    });
  }

  function focusPoiById(id) {
    const feat = state.data.lokasi.features.find((f) => f.properties.id === id);
    if (!feat || !hasSourcedPoint(feat)) return;
    const p = feat.properties;
    state.selectedPoiId = id;
    highlightPoiCard(id);

    if (!state.layersVisible.poi) {
      state.layersVisible.poi = true;
      $("chk-layer-poi").checked = true;
      renderPoiListAndMarkers();
    }

    // Close the mobile drawer before focusing the pin.
    if (window.innerWidth <= 820) setMobileDrawerOpen(false);

    if (map) {
      // ponytail: Use an immediate view change so a preceding scope animation cannot steal the popup.
      map.stop().closePopup().setView([p.lat, p.lon], 16, { animate: false });
      poiMarkersById.get(id)?.openPopup();
    }
  }

  function bindPopupButtonHandlers() {
    document.querySelectorAll("[data-share]").forEach(btn => {
      btn.onclick = async () => {
        const text = btn.dataset.share;
        try {
          if (navigator.share) await navigator.share({text});
          else { await navigator.clipboard.writeText(text); showToast("Tautan disalin"); }
        } catch (e) { if (e.name !== "AbortError") window.prompt("Salin lokasi", text); }
      };
    });
    document.querySelectorAll("[data-copy-coords]").forEach((btn) => {
      btn.onclick = async () => {
        const txt = btn.dataset.copyCoords;
        try {
          await navigator.clipboard.writeText(txt);
          showToast(`Koordinat disalin: ${txt}`);
        } catch (_e) {
          showToast(`Koordinat: ${txt}`);
        }
      };
    });

    document.querySelectorAll("[data-measure-from]").forEach((btn) => {
      btn.onclick = () => {
        const [lat, lon] = btn.dataset.measureFrom.split(",").map(Number);
        map.closePopup();
        startMeasurement(L.latLng(lat, lon));
      };
    });
  }

  // --------------------------------------------------------------------------
  // Tab 3: Jorong Directory & Data Export / Import
  // --------------------------------------------------------------------------
  function renderJorongDirectory() {
    const north = state.data.nagari.features.find((f) => f.properties.id === "nagari-simpang-utara").properties;
    $("utara-population").textContent = `${formatNumber(north.penduduk)} jiwa · Smt I 2026`;
    $("jorong-directory").innerHTML = state.data.jorong.features.map(({ properties: p }) =>
      `<li class="jorong-dir-item"><div class="jorong-dir-head">${escapeHtml(p.nama)}</div>
      <div class="jorong-dir-sub">Tanpa garis batas · ${sourceLink(p.sumber_nama, "Daftar BPS")}</div></li>`
    ).join("");
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Mengunduh ${filename}`);
  }

  function exportCsvLocations() {
    const rows = [
      [
        "ID",
        "Nama Lokasi",
        "Kategori",
        "Subkategori",
        "Jorong",
        "Nagari",
        "Alamat",
        "Kode Resmi",
        "Kontak Terbitan",
        "Sumber Atribut",
        "Lintang",
        "Bujur",
        "Status Koordinat",
        "Sumber Koordinat",
        "Catatan Koordinat",
        "Status Survei",
        "Prioritas Survei",
        "Uji Survei",
        "Tanggal Pembaruan Rencana Survei"
      ]
    ];
    state.data.lokasi.features.forEach((f) => {
      const p = f.properties;
      rows.push([
        p.id,
        p.nama,
        p.kategori,
        p.subkategori,
        p.jorong,
        p.wilayah_nagari,
        p.alamat,
        p.kode_resmi,
        p.kontak,
        p.sumber_atribut,
        hasSourcedPoint(f) ? p.lat : null,
        hasSourcedPoint(f) ? p.lon : null,
        locationStatus(f)[0],
        p.sumber_koordinat,
        p.catatan_koordinat,
        p.status_survei,
        p.prioritas_survei,
        p.uji_survei,
        p.tanggal_pembaruan_rencana_survei
      ]);
    });

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadFile("lokasi-simpang-alahan-mati-utara.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
  }

  function handleGeoJsonUpload(file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        customLayerGroup.clearLayers();
        const layer = L.geoJSON(parsed, {
          style: {
            color: "#8B1E3F",
            weight: 2.5,
            fillColor: "#D95D39",
            fillOpacity: 0.35
          },
          onEachFeature: (feat, lyr) => {
            const props = feat.properties || {};
            const rows = Object.entries(props)
              .slice(0, 8)
              .map(([k, v]) => `<div class="popup-meta-row"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`)
              .join("");
            lyr.bindPopup(`<div class="popup-body"><strong>Data GeoJSON Kustom</strong>${rows || "<p>Tidak ada atribut.</p>"}</div>`);
          }
        }).addTo(customLayerGroup);

        if (layer.getBounds().isValid()) {
          map.fitBounds(layer.getBounds(), { padding: [32, 32] });
        }
        $("custom-layer-name").textContent = `Aktif: ${file.name}`;
        $("custom-layer-status").hidden = false;
        showToast(`Berhasil memuat ${file.name}`);
      } catch (_err) {
        showToast("Format file GeoJSON tidak valid.");
      }
    };
    reader.readAsText(file);
  }

  // --------------------------------------------------------------------------
  // Distance Measurement Tool
  // --------------------------------------------------------------------------
  function startMeasurement(initialLatLng = null) {
    state.measuring = true;
    state.measurePoints = [];
    measureLayerGroup.clearLayers();
    $("map").classList.add("is-measuring");
    $("btn-measure-distance").setAttribute("aria-pressed", "true");
    $("measure-banner").hidden = false;

    if (initialLatLng) {
      addMeasurePoint(initialLatLng);
    } else {
      updateMeasureReadout();
    }
  }

  function stopMeasurement() {
    state.measuring = false;
    state.measurePoints = [];
    measureLayerGroup.clearLayers();
    $("map").classList.remove("is-measuring");
    $("btn-measure-distance").setAttribute("aria-pressed", "false");
    $("measure-banner").hidden = true;
  }

  function addMeasurePoint(latlng) {
    state.measurePoints.push(latlng);
    redrawMeasurement();
  }

  function redrawMeasurement() {
    measureLayerGroup.clearLayers();
    if (state.measurePoints.length > 0) {
      if (state.measurePoints.length >= 3) L.polygon(state.measurePoints, {
        color:"#99401b", weight:1, fillOpacity:.14, interactive:false
      }).addTo(measureLayerGroup);
      L.polyline(state.measurePoints, {
        color: "#CE4B27",
        weight: 3.5,
        dashArray: "6 5"
      }).addTo(measureLayerGroup);

      state.measurePoints.forEach((pt, idx) => {
        L.circleMarker(pt, {
          radius: 6,
          color: "#FFFFFF",
          weight: 2,
          fillColor: idx === 0 ? "#1F6F52" : "#CE4B27",
          fillOpacity: 1
        })
          .bindTooltip(idx === 0 ? "Titik Awal" : `Titik ${idx + 1}`, { direction: "top" })
          .addTo(measureLayerGroup);
      });
    }
    updateMeasureReadout();
  }

  function updateMeasureReadout() {
    const pts = state.measurePoints;
    if (pts.length < 2) {
      $("measure-total-text").textContent = "0,00 km (0 m)";
      $("measure-eta-text").textContent =
        pts.length === 0
          ? "Klik titik-titik di peta untuk mulai mengukur"
          : "Klik titik berikutnya untuk menghitung jarak";
      return;
    }

    let totalMeters = 0;
    for (let i = 1; i < pts.length; i++) {
      totalMeters += map.distance(pts[i - 1], pts[i]);
    }
    const km = totalMeters / 1000;
    // Spherical area for a simple polygon with an implicit closing edge.
    const rad = Math.PI / 180;
    const area = Math.abs(pts.reduce((sum, a, i) => {
      const b = pts[(i+1) % pts.length];
      return sum + (b.lng-a.lng)*rad*(Math.sin(a.lat*rad)+Math.sin(b.lat*rad));
    },0)) * 6371000 ** 2 / 2;

    $("measure-total-text").textContent = `${formatNumber(km, 2)} km (${formatNumber(Math.round(totalMeters))} m)`;
    $("measure-eta-text").textContent = `${pts.length} titik · garis lurus${pts.length >= 3 ? " · luas perkiraan " + formatNumber(area/10000, 3) + " ha" : " · tambah titik untuk luas"}`;
  }

  // --------------------------------------------------------------------------
  // Scope, Tabs & UI Controls Wiring
  // --------------------------------------------------------------------------
  function activateTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const active = panel.id === tabId;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
  }

  function setScope(scopeKey, shouldZoom = false) {
    if (scopeKey !== state.scope && shouldZoom) state.selectedRegionName = null;
    state.scope = scopeKey;
    $("scope-utara").classList.toggle("is-active", scopeKey === "utara");
    $("scope-kecamatan").classList.toggle("is-active", scopeKey === "kecamatan");
    renderCategoryChips();
    renderPoiListAndMarkers();

    if (shouldZoom) {
      if (scopeKey === "utara") {
        focusSimpangUtara();
      } else {
        focusKecamatan();
      }
    }
  }

  function focusSimpangUtara() {
    if (!map || !state.data.nagari) return;
    const feat = state.data.nagari.features.find((f) => f.properties.id === "nagari-simpang-utara");
    if (feat) {
      const layer = L.geoJSON(feat);
      map.fitBounds(layer.getBounds(), { padding: [28, 28] });
    }
  }

  function focusKecamatan() {
    if (!map || !state.data.nagari) return;
    const layer = L.geoJSON(state.data.nagari);
    map.fitBounds(layer.getBounds(), { padding: [28, 28] });
  }

  function setMobileDrawerOpen(isOpen) {
    const panel = $("sidebar-panel");
    const btn = $("mobile-sidebar-toggle");
    panel.classList.toggle("is-collapsed", !isOpen);
    panel.inert = window.innerWidth <= 820 && !isOpen;
    btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    $("mobile-toggle-label").textContent = isOpen ? "Tutup Panel" : "Menu Peta";
    if (map) {
      setTimeout(() => map.invalidateSize(), 280);
    }
  }

  function bindUIEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => activateTab(btn.dataset.tab));
    });

    $("show-unlocated").addEventListener("change", (e) => {
      state.showUnlocated = e.target.checked;
      renderPoiListAndMarkers();
    });
    // Search
    const searchInput = $("search-input");
    const clearBtn = $("search-clear-btn");
    searchInput.addEventListener("input", () => {
      state.searchQuery = searchInput.value;
      clearBtn.hidden = state.searchQuery.length === 0;
      renderPoiListAndMarkers();
    });

    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      state.searchQuery = "";
      clearBtn.hidden = true;
      renderPoiListAndMarkers();
    });

    // Scope toggle
    $("scope-utara").addEventListener("click", () => setScope("utara", true));
    $("scope-kecamatan").addEventListener("click", () => setScope("kecamatan", true));

    // Reset filters
    $("reset-filters-btn").addEventListener("click", () => {
      state.activeCategory = "all";
      state.searchQuery = "";
      state.selectedRegionName = null;
      $("search-input").value = "";
      $("search-clear-btn").hidden = true;
      renderCategoryChips();
      renderPoiListAndMarkers();
    });

    // Thematic metric select
    $("thematic-metric-select").addEventListener("change", (e) => {
      state.thematicMetric = e.target.value;
      if (map && state.thematicMetric !== "administrasi") {
        map.closePopup();
        focusKecamatan();
      }
      renderPolygons();
    });

    // Opacity slider
    $("polygon-opacity").addEventListener("input", (e) => {
      const pct = Number(e.target.value);
      state.polygonOpacity = pct / 100;
      $("opacity-readout").textContent = `${pct}%`;
      renderPolygons();
    });

    // Basemap buttons
    document.querySelectorAll("[data-basemap]").forEach((btn) => {
      btn.addEventListener("click", () => setBasemap(btn.dataset.basemap));
    });

    // Layer popover
    const layerPopover = $("layer-popover");
    const layerBtn = $("btn-layer-popover");
    layerBtn.addEventListener("click", () => {
      const opening = layerPopover.hidden;
      layerPopover.hidden = !opening;
      layerBtn.setAttribute("aria-expanded", opening ? "true" : "false");
    });

    $("close-layer-popover").addEventListener("click", () => {
      layerPopover.hidden = true;
      layerBtn.setAttribute("aria-expanded", "false");
    });

    $("chk-layer-nagari").addEventListener("change", (e) => {
      state.layersVisible.nagari = e.target.checked;
      renderPolygons();
    });
    $("chk-layer-poi").addEventListener("change", (e) => {
      state.layersVisible.poi = e.target.checked;
      renderPoiListAndMarkers();
    });
    $("chk-layer-labels").addEventListener("change", (e) => {
      state.layersVisible.labels = e.target.checked;
      renderPolygons();
    });
    $("chk-layer-network").addEventListener("change", (e) => {
      state.layersVisible.network = e.target.checked;
      updateKey();
      if (map && networkLayerGroup) renderNetworkLayer();
    });

    // Measure distance
    $("btn-measure-distance").addEventListener("click", () => {
      if (!map) return;
      if (state.measuring) {
        stopMeasurement();
      } else {
        startMeasurement();
      }
    });
    $("measure-undo-btn").addEventListener("click", () => {
      state.measurePoints.pop();
      redrawMeasurement();
    });
    $("measure-reset-btn").addEventListener("click", () => {
      state.measurePoints = [];
      redrawMeasurement();
    });
    $("measure-done-btn").addEventListener("click", stopMeasurement);

    // Quick Focus buttons
    $("btn-focus-utara").addEventListener("click", () => {
      setScope("utara", true);
    });
    $("btn-focus-kecamatan").addEventListener("click", () => {
      setScope("kecamatan", true);
    });

    // Fullscreen & Print
    $("btn-fullscreen").addEventListener("click", () => {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {
            showToast("Browser menolak mode layar penuh.");
          });
        } else {
          showToast("Mode layar penuh tidak didukung di browser ini.");
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    });
    $("btn-print").addEventListener("click", () => window.print());

    // Data exports & custom GeoJSON upload
    $("btn-export-jorong").addEventListener("click", () => {
      if (!state.data.jorong) return;
      downloadFile(
        "daftar-jorong-simpang-utara-tanpa-geometri.geojson",
        JSON.stringify(state.data.jorong, null, 2),
        "application/geo+json"
      );
    });
    $("btn-export-nagari").addEventListener("click", () => {
      if (!state.data.nagari) return;
      downloadFile(
        "batas-nagari-big-simpang-alahan-mati.geojson",
        JSON.stringify(state.data.nagari, null, 2),
        "application/geo+json"
      );
    });
    $("btn-export-poi-geojson").addEventListener("click", () => {
      if (!state.data.lokasi) return;
      downloadFile(
        "lokasi-simpang-alahan-mati-utara.geojson",
        JSON.stringify({ type: "FeatureCollection", features: state.data.lokasi.features.filter(hasSourcedPoint) }, null, 2),
        "application/geo+json"
      );
    });
    $("btn-export-poi-csv").addEventListener("click", exportCsvLocations);

    $("geojson-upload").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleGeoJsonUpload(e.target.files[0]);
      }
    });
    $("clear-custom-layer").addEventListener("click", () => {
      if (customLayerGroup) customLayerGroup.clearLayers();
      $("custom-layer-status").hidden = true;
      $("geojson-upload").value = "";
      showToast("Layer GeoJSON kustom dihapus.");
    });

    // Mobile drawer toggle button & sheet handle
    $("mobile-sidebar-toggle").addEventListener("click", () => {
      const currentlyOpen = !$("sidebar-panel").classList.contains("is-collapsed");
      setMobileDrawerOpen(!currentlyOpen);
    });

    const sheetHandle = $("drawer-sheet-handle");
    if (sheetHandle) {
      sheetHandle.addEventListener("click", () => {
        setMobileDrawerOpen(false);
      });
    }
  }

  // --------------------------------------------------------------------------
  // Bootstrap Application (Fail-Safe Order)
  // --------------------------------------------------------------------------
  async function bootstrap() {
    // Bind UI events immediately so buttons/tabs/drawer always work
    bindUIEvents();

    try {
      await loadAllData();
      renderCategoryChips();
      renderPoiListAndMarkers();
      renderJorongDirectory();
      const activeFeatures = getActiveCollection().features;
      const rangeInfo = computeMetricRange(activeFeatures, state.thematicMetric);
      renderLegend(rangeInfo);
      renderThematicChart(rangeInfo);
    } catch (err) {
      console.error(err);
      showToast("Gagal memuat data wilayah: " + err.message);
      return;
    }

    try {
      initMap();
      setupTools();
      renderPolygons();
      renderNetworkLayer();
      renderPoiListAndMarkers();
      focusSimpangUtara();
      if (window.innerWidth <= 820) setMobileDrawerOpen(false);
    } catch (err) {
      console.error(err);
      showToast("Peta gagal dimuat: " + err.message);
    }
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
