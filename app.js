/* ==========================================================================
   Lógica Interactiva — Archivo Familiar Hernández Jiménez
   Incluye Árbol G0–G7, Galería de 15 Biografías Documentadas, Hallazgos 2026,
   Mapa Cartográfico, Monografías por Rama, Censo Enriquecido (273 fichas con
   Registros y Entorno Histórico) y Modal Biográfico Integral.
   ========================================================================== */

(function () {
  const DATA = window.FAMILY_ARCHIVE;
  if (!DATA) return;

  const STATUS_META = {
    confirmed: { label: "Confirmado documental", cls: "badge-confirmed" },
    family: { label: "Testimonio familiar", cls: "badge-family" },
    pending: { label: "Por confirmar", cls: "badge-pending" },
    new: { label: "Nuevo hallazgo 2026", cls: "badge-new" }
  };

  let currentPerspective = "hermanos";
  let activeLocationId = "leon";
  let activeBranchId = "rama1";
  let activeBioFilter = "all";
  let activeBioId = (DATA.biographies && DATA.biographies[0]) ? DATA.biographies[0].id : "";
  let includeSupplementary = true;

  const bioMap = Object.fromEntries((DATA.biographies || []).map((b) => [b.id, b]));

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderBadge(status) {
    const info = STATUS_META[status] || STATUS_META.pending;
    return `<span class="badge ${info.cls}">${escapeHtml(info.label)}</span>`;
  }

  function findEnrichedMemberByName(name) {
    const pool = (DATA.censusMembers || []).concat(DATA.supplementaryMembers || []);
    const clean = String(name || "").toLowerCase();
    return pool.find((m) => m.name.toLowerCase() === clean) ||
      pool.find((m) => clean.includes(m.name.toLowerCase()) || m.name.toLowerCase().includes(clean));
  }

  /* 1. Selector de Perspectiva Familiar y Árbol Directo */
  function renderDirectTree() {
    const container = document.getElementById("tree-container");
    const hintEl = document.getElementById("perspective-hint");
    if (!container) return;

    const persp = DATA.perspectives[currentPerspective] || DATA.perspectives.hermanos;
    if (hintEl) hintEl.textContent = persp.hint;

    container.innerHTML = DATA.directTree.map((band) => {
      const kinship = persp.genLabels[band.gen] || "";
      const cards = band.nodes.map((node) => {
        const hasBio = Boolean(node.bioId && bioMap[node.bioId]);
        return `
          <button type="button" class="ancestor-node" data-tree-id="${escapeHtml(node.id)}">
            <div class="ancestor-node-top">
              <span class="branch-tag">${escapeHtml(node.branch)}</span>
              ${renderBadge(node.status)}
            </div>
            <div class="ancestor-name">${escapeHtml(node.name)}</div>
            <div class="ancestor-meta">${escapeHtml(node.dates)}</div>
            <div class="ancestor-role">${escapeHtml(node.role)}</div>
            ${hasBio ? `<div style="margin-top:0.35rem;"><span class="badge badge-bio">📖 Biografía documentada</span></div>` : ""}
          </button>
        `;
      }).join("");

      return `
        <div class="gen-band">
          <div class="gen-band-header">
            <div>
              <h3 class="gen-title">Generación ${escapeHtml(band.gen.replace("G", ""))} <span class="mono-code">${escapeHtml(band.era)}</span></h3>
            </div>
            <span class="gen-kinship-tag">${escapeHtml(kinship)}</span>
          </div>
          <div class="gen-cards-grid">${cards}</div>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-tree-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-tree-id");
        for (const band of DATA.directTree) {
          const found = band.nodes.find((n) => n.id === id);
          if (found) {
            const matched = findEnrichedMemberByName(found.name);
            openPersonModal({
              name: found.name,
              gen: band.gen,
              branch: found.branch,
              status: found.status,
              dates: found.dates,
              role: found.role,
              note: found.details,
              records: found.records || (matched && matched.records) || "",
              environment: found.environment || (matched && matched.environment) || "",
              bioId: found.bioId || (matched && matched.bioId) || ""
            });
            break;
          }
        }
      });
    });
  }

  /* 2. Galería y Lector de Biografías Documentadas */
  function renderBiographiesSection() {
    const filterBar = document.getElementById("bio-filter-bar");
    const listEl = document.getElementById("biographies-list");
    const readerEl = document.getElementById("biography-reader");
    if (!filterBar || !listEl || !readerEl || !DATA.biographies) return;

    const filters = [
      { id: "all", label: `Todas las biografías (${DATA.biographies.length})` },
      { id: "nucleo", label: "Núcleo Central" },
      { id: "rama1", label: "Rama 1: Hernández-Gascón" },
      { id: "rama2", label: "Rama 2: Rizo-Hernández" },
      { id: "rama3", label: "Rama 3: Jiménez / La Tepuza" },
      { id: "rama4", label: "Rama 4: Ruiz-Galindo" },
      { id: "rama5", label: "Rama 5: Hernández-Mena" }
    ];

    filterBar.innerHTML = filters.map((f) => `
      <button type="button" class="pill-btn ${f.id === activeBioFilter ? "active" : ""}" data-bio-filter="${escapeHtml(f.id)}">
        ${escapeHtml(f.label)}
      </button>
    `).join("");

    const filteredBios = DATA.biographies.filter((b) =>
      activeBioFilter === "all" ? true : b.branchId === activeBioFilter
    );

    if (filteredBios.length && !filteredBios.some((b) => b.id === activeBioId)) {
      activeBioId = filteredBios[0].id;
    }

    listEl.innerHTML = filteredBios.map((b) => `
      <button type="button" class="bio-selector-card ${b.id === activeBioId ? "active" : ""}" data-bio-select="${escapeHtml(b.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;">
          <span class="mono-code">${escapeHtml(b.gen)}</span>
          ${renderBadge(b.status)}
        </div>
        <div style="font-family:var(--font-display);font-size:1.22rem;font-weight:700;line-height:1.18;color:var(--ink-primary);">
          ${escapeHtml(b.name)}
        </div>
        <div style="font-size:0.79rem;color:var(--accent-terracotta);font-weight:600;">
          ${escapeHtml(b.subtitle)}
        </div>
        <div style="font-size:0.78rem;color:var(--ink-muted);">
          ${escapeHtml(b.dates)} · ${escapeHtml(b.places)}
        </div>
      </button>
    `).join("");

    const bio = bioMap[activeBioId] || filteredBios[0];
    if (bio) {
      readerEl.innerHTML = buildBiographyArticleHtml(bio);
    }

    filterBar.querySelectorAll("[data-bio-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBioFilter = btn.getAttribute("data-bio-filter");
        renderBiographiesSection();
      });
    });

    listEl.querySelectorAll("[data-bio-select]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBioId = btn.getAttribute("data-bio-select");
        renderBiographiesSection();
        if (window.innerWidth <= 960) {
          readerEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  }

  function buildBiographyArticleHtml(bio) {
    const persp = DATA.perspectives[currentPerspective] || DATA.perspectives.hermanos;
    const genExplain = persp.genLabels[bio.gen] || `Generación ${bio.gen}`;
    return `
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;margin-bottom:0.55rem;">
        <span class="mono-code">${escapeHtml(bio.gen)}</span>
        <span class="badge badge-family">${escapeHtml(bio.branchLabel)}</span>
        ${renderBadge(bio.status)}
      </div>
      <h3 style="font-family:var(--font-display);font-size:clamp(1.65rem,2.6vw,2.2rem);line-height:1.12;margin:0 0 0.25rem;">
        ${escapeHtml(bio.name)}
      </h3>
      <div style="font-size:0.95rem;font-weight:600;color:var(--accent-terracotta);margin-bottom:0.35rem;">
        ${escapeHtml(bio.subtitle)}
      </div>
      <div style="font-size:0.84rem;color:var(--ink-muted);margin-bottom:0.65rem;">
        <strong>Fechas:</strong> ${escapeHtml(bio.dates)} · <strong>Geografía vital:</strong> ${escapeHtml(bio.places)} · <strong>Parentesco (${escapeHtml(currentPerspective === "hijos" ? "G0" : "G1")}):</strong> ${escapeHtml(genExplain)}
      </div>

      <div class="bio-traits-row">
        ${(bio.traits || []).map((t) => `<span class="bio-trait-chip">${escapeHtml(t)}</span>`).join("")}
      </div>

      ${bio.epigraph ? `<blockquote class="bio-epigraph">«${escapeHtml(bio.epigraph)}»</blockquote>` : ""}

      <div class="prose-editorial">
        <h4>Entorno histórico, social y cotidiano</h4>
        <p>${escapeHtml(bio.environmentContext)}</p>

        <h4>Semblanza biográfica y rasgos de personalidad documentados</h4>
        ${(bio.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      </div>

      <div class="modal-section-box">
        <div class="modal-section-label">Expediente de Registros y Fuentes Primarias</div>
        <div style="font-size:0.86rem;color:var(--ink-secondary);line-height:1.6;">
          ${escapeHtml(bio.sources)}
        </div>
      </div>

      ${(bio.milestones && bio.milestones.length) ? `
        <div class="bio-milestones">
          <div class="modal-section-label" style="margin-bottom:0.15rem;">Cronología Documentada del Personaje</div>
          ${bio.milestones.map((m) => `
            <div class="bio-milestone-item">
              <span class="mono-code">${escapeHtml(m.year)}</span>
              <span style="color:var(--ink-secondary);">${escapeHtml(m.event)}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}
    `;
  }

  /* 3. Nuevos Hallazgos Documentales e Históricos (2026) */
  function renderDiscoveries() {
    const el = document.getElementById("discoveries-container");
    if (!el) return;
    el.innerHTML = DATA.discoveries2026.map((d) => `
      <article class="discovery-card">
        <div><span class="badge badge-new">${escapeHtml(d.branch)}</span></div>
        <h3>${escapeHtml(d.title)}</h3>
        <p>${escapeHtml(d.summary)}</p>
        <div class="discovery-source"><strong>Fuente verificada:</strong> ${escapeHtml(d.source)}</div>
      </article>
    `).join("");
  }

  /* 4. Mapa Cartográfico Interactivo del Corredor Occidente–Bajío */
  function renderMap() {
    const svgWrap = document.getElementById("map-svg-wrap");
    const detailWrap = document.getElementById("map-detail-panel");
    if (!svgWrap || !detailWrap) return;

    const routes = [
      { from: "sanmiguel", to: "leon", label: "Rama 1" },
      { from: "jesusmaria", to: "leon", label: "Rama 2" },
      { from: "arandas", to: "leon", label: "Rama 5" },
      { from: "zamora", to: "tepuza", label: "Rama 3" },
      { from: "tepuza", to: "leon", label: "Rama 3" },
      { from: "guadalajara", to: "leon", label: "Rama 4 / 3" },
      { from: "atotonilquillo", to: "guadalajara", label: "Rama 4" },
      { from: "tecolotlan", to: "guadalajara", label: "Ojo de Agua" },
      { from: "leon", to: "irapuato", label: "Padró Jiménez" }
    ];

    const locMap = Object.fromEntries(DATA.locations.map((l) => [l.id, l]));

    const pathsSvg = routes.map((r) => {
      const a = locMap[r.from];
      const b = locMap[r.to];
      if (!a || !b) return "";
      const mx = (a.x + b.x) / 2;
      const my = Math.min(a.y, b.y) - 22;
      return `<path d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" fill="none" stroke="var(--accent-terracotta)" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.62" />`;
    }).join("");

    const pinsSvg = DATA.locations.map((loc) => {
      const isSelected = loc.id === activeLocationId;
      const isHub = loc.id === "leon";
      const fill = isSelected ? "var(--accent-terracotta)" : (isHub ? "var(--accent-ochre)" : "var(--ink-primary)");
      const rOuter = isSelected ? 11 : (isHub ? 9.5 : 7);
      const labelY = loc.y < 145 ? loc.y - 14 : loc.y + 20;
      return `
        <g class="map-pin" data-loc-id="${escapeHtml(loc.id)}" role="button" tabindex="0" aria-label="${escapeHtml(loc.name)}">
          <circle class="pin-outer" cx="${loc.x}" cy="${loc.y}" r="${rOuter + 4}" fill="${fill}" opacity="${isSelected ? "0.24" : "0.1"}" />
          <circle cx="${loc.x}" cy="${loc.y}" r="${rOuter}" fill="${fill}" stroke="var(--bg-surface)" stroke-width="2" />
          <text x="${loc.x}" y="${labelY}" text-anchor="middle" font-size="12" font-weight="${isSelected || isHub ? "700" : "500"}" fill="var(--ink-primary)">${escapeHtml(loc.name.split(",")[0].replace("Hacienda ", "Hda. "))}</text>
        </g>
      `;
    }).join("");

    svgWrap.innerHTML = `
      <svg class="map-svg" viewBox="0 0 650 335" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mapa histórico de raíces y migración familiar entre Jalisco, Michoacán y Guanajuato">
        <rect x="4" y="4" width="642" height="327" rx="10" fill="var(--bg-paper)" stroke="var(--rule-hairline)" />
        <ellipse cx="235" cy="205" rx="145" ry="95" fill="var(--accent-ochre-soft)" opacity="0.45" />
        <ellipse cx="400" cy="155" rx="75" ry="62" fill="var(--accent-terracotta-soft)" opacity="0.52" />
        <ellipse cx="515" cy="152" rx="85" ry="68" fill="var(--accent-cypress-soft)" opacity="0.5" />
        <ellipse cx="432" cy="256" rx="96" ry="56" fill="var(--accent-slate-soft)" opacity="0.52" />
        <path d="M 245 252 Q 290 242 338 253 Q 305 268 248 262 Z" fill="var(--accent-slate)" opacity="0.28" />
        <text x="292" y="274" text-anchor="middle" font-size="12" font-style="italic" fill="var(--ink-muted)">Lago de Chapala</text>
        <path d="M 338 252 Q 395 235 445 224 Q 505 215 565 218" fill="none" stroke="var(--accent-slate)" stroke-width="2" opacity="0.3" />
        <text x="145" y="42" font-size="12" font-weight="600" letter-spacing="1.5" fill="var(--ink-muted)">JALISCO CENTRO Y SUR</text>
        <text x="385" y="76" text-anchor="middle" font-size="12" font-weight="600" letter-spacing="1.5" fill="var(--accent-terracotta)">LOS ALTOS</text>
        <text x="530" y="68" text-anchor="middle" font-size="12" font-weight="600" letter-spacing="1.5" fill="var(--accent-cypress)">GUANAJUATO (BAJÍO)</text>
        <text x="455" y="316" text-anchor="middle" font-size="12" font-weight="600" letter-spacing="1.5" fill="var(--accent-slate)">NORTE DE MICHOACÁN</text>
        ${pathsSvg}
        ${pinsSvg}
      </svg>
    `;

    const activeLoc = locMap[activeLocationId] || DATA.locations[0];
    const pillsHtml = DATA.locations.map((l) => `
      <button type="button" class="pill-btn ${l.id === activeLoc.id ? "active" : ""}" data-pill-loc="${escapeHtml(l.id)}">
        ${escapeHtml(l.name.split(",")[0])}
      </button>
    `).join("");

    detailWrap.innerHTML = `
      <div class="map-detail-region">${escapeHtml(activeLoc.region)}</div>
      <h3 class="map-detail-title">${escapeHtml(activeLoc.name)}</h3>
      <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-bottom:0.85rem;">
        ${activeLoc.branches.map((b) => `<span class="badge badge-family">${escapeHtml(b)}</span>`).join("")}
      </div>
      <p style="font-size:0.92rem;color:var(--ink-secondary);margin:0 0 0.85rem;">${escapeHtml(activeLoc.summary)}</p>
      <div style="padding:0.75rem 0.9rem;background:var(--bg-paper);border:1px solid var(--rule-hairline);border-radius:var(--radius-sm);font-size:0.82rem;color:var(--ink-secondary);">
        <strong>Sitios y referencias clave:</strong> ${escapeHtml(activeLoc.landmarks)}
      </div>
      <div style="margin-top:1rem;font-size:0.76rem;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-muted);">Explorar las 12 localidades del linaje:</div>
      <div class="map-Quick-pills">${pillsHtml}</div>
    `;

    svgWrap.querySelectorAll("[data-loc-id]").forEach((pin) => {
      pin.addEventListener("click", () => {
        activeLocationId = pin.getAttribute("data-loc-id");
        renderMap();
      });
    });

    detailWrap.querySelectorAll("[data-pill-loc]").forEach((pill) => {
      pill.addEventListener("click", () => {
        activeLocationId = pill.getAttribute("data-pill-loc");
        renderMap();
      });
    });
  }

  /* 5. Monografías por Rama */
  function renderBranchTabs() {
    const tabsEl = document.getElementById("branch-tabs");
    const panelEl = document.getElementById("branch-panel");
    if (!tabsEl || !panelEl) return;

    const tabOrder = [
      { id: "nucleo", label: "Núcleo Central (10)" },
      { id: "rama1", label: "Rama 1: Hernández-Gascón (40)" },
      { id: "rama2", label: "Rama 2: Rizo-Hernández (19)" },
      { id: "rama3", label: "Rama 3: Jiménez-López / Tepuza (94)" },
      { id: "rama4", label: "Rama 4: Ruiz-Galindo (69)" },
      { id: "rama5", label: "Rama 5: Hernández-Mena (25)" }
    ];

    tabsEl.innerHTML = tabOrder.map((t) => `
      <button type="button" class="branch-tab ${t.id === activeBranchId ? "active" : ""}" data-branch-tab="${escapeHtml(t.id)}">
        ${escapeHtml(t.label)}
      </button>
    `).join("");

    const detail = DATA.branchesDetail[activeBranchId] || DATA.branchesDetail.rama1;
    panelEl.innerHTML = `
      <div class="branch-panel-grid">
        <div class="prose-editorial">
          <div class="editorial-kicker">${escapeHtml(detail.kicker)}</div>
          <h3>${escapeHtml(detail.title)}</h3>
          <p style="font-size:1.05rem;color:var(--ink-primary);font-weight:500;">${escapeHtml(detail.lead)}</p>
          ${detail.html}
        </div>
        <aside class="branch-sidebar-box">
          <h4 style="font-family:var(--font-display);font-size:1.25rem;margin:0 0 0.75rem;">Censo de esta división</h4>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.55rem;margin-bottom:1rem;">
            <div style="padding:0.6rem;background:var(--bg-surface);border:1px solid var(--rule-hairline);border-radius:6px;">
              <div style="font-family:var(--font-display);font-size:1.55rem;font-weight:700;">${detail.stats.total}</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">Total catalogado</div>
            </div>
            <div style="padding:0.6rem;background:var(--bg-surface);border:1px solid var(--rule-hairline);border-radius:6px;">
              <div style="font-family:var(--font-display);font-size:1.55rem;font-weight:700;color:var(--status-confirmed-fg);">${detail.stats.confirmed}</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">Confirmados</div>
            </div>
            <div style="padding:0.6rem;background:var(--bg-surface);border:1px solid var(--rule-hairline);border-radius:6px;">
              <div style="font-family:var(--font-display);font-size:1.55rem;font-weight:700;color:var(--status-family-fg);">${detail.stats.family}</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">Testimonio fam.</div>
            </div>
            <div style="padding:0.6rem;background:var(--bg-surface);border:1px solid var(--rule-hairline);border-radius:6px;">
              <div style="font-family:var(--font-display);font-size:1.55rem;font-weight:700;">${detail.stats.pending}</div>
              <div style="font-size:0.75rem;color:var(--ink-muted);">Por confirmar</div>
            </div>
          </div>
          <div style="border-top:1px solid var(--rule-hairline);padding-top:0.85rem;margin-bottom:1rem;">
            <div style="font-size:0.76rem;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);margin-bottom:0.45rem;">Puntos clave</div>
            <ul style="margin:0;padding-left:1.1rem;font-size:0.84rem;color:var(--ink-secondary);">
              ${detail.highlights.map((h) => `<li style="margin-bottom:0.4rem;">${escapeHtml(h)}</li>`).join("")}
            </ul>
          </div>
          <button type="button" class="btn-secondary" style="width:100%;" id="jump-to-branch-census">
            Filtrar esta rama en el directorio ↓
          </button>
        </aside>
      </div>
    `;

    tabsEl.querySelectorAll("[data-branch-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBranchId = btn.getAttribute("data-branch-tab");
        renderBranchTabs();
      });
    });

    const jumpBtn = document.getElementById("jump-to-branch-census");
    if (jumpBtn) {
      jumpBtn.addEventListener("click", () => {
        const branchSelect = document.getElementById("filter-branch");
        if (branchSelect) {
          branchSelect.value = activeBranchId;
          renderDirectory();
        }
        const dirSection = document.getElementById("censo");
        if (dirSection) dirSection.scrollIntoView({ behavior: "smooth" });
      });
    }
  }

  /* 6. Tabla Resumen del Censo y Línea del Tiempo */
  function renderCensusSummaryTable() {
    const tbody = document.getElementById("census-summary-tbody");
    if (!tbody) return;
    tbody.innerHTML = DATA.meta.censusSummary.map((r) => `
      <tr>
        <td><strong>${escapeHtml(r.label)}</strong></td>
        <td>${r.confirmed}</td>
        <td>${r.family}</td>
        <td>${r.pending}</td>
        <td><strong>${r.total}</strong></td>
      </tr>
    `).join("") + `
      <tr style="background:var(--bg-elevated);font-weight:700;">
        <td>Total general (sin duplicaciones entre ramas)</td>
        <td>63</td>
        <td>27</td>
        <td>167</td>
        <td>257</td>
      </tr>
    `;
  }

  function renderTimeline() {
    const el = document.getElementById("timeline-container");
    if (!el) return;
    el.innerHTML = DATA.timeline.map((item) => `
      <div class="timeline-item">
        <div class="timeline-year">${escapeHtml(item.year)}</div>
        <h4 class="timeline-title">${escapeHtml(item.title)}</h4>
        <p style="margin:0;font-size:0.9rem;color:var(--ink-secondary);">${escapeHtml(item.text)}</p>
      </div>
    `).join("");
  }

  /* 7. Buscador y Directorio Integral Enriquecido (257 base + 16 complementarios) */
  function renderDirectory() {
    const grid = document.getElementById("directory-grid");
    const countEl = document.getElementById("directory-count");
    const qInput = document.getElementById("search-query");
    const branchSel = document.getElementById("filter-branch");
    const statusSel = document.getElementById("filter-status");
    if (!grid) return;

    const query = (qInput ? qInput.value : "").trim().toLowerCase();
    const branchVal = branchSel ? branchSel.value : "all";
    const statusVal = statusSel ? statusSel.value : "all";

    const pool = includeSupplementary
      ? DATA.censusMembers.concat(DATA.supplementaryMembers)
      : DATA.censusMembers;

    const filtered = pool.filter((m) => {
      if (branchVal !== "all" && m.branchId !== branchVal) return false;
      if (statusVal === "has_bio") {
        if (!m.bioId || !bioMap[m.bioId]) return false;
      } else if (statusVal !== "all" && m.status !== statusVal) {
        return false;
      }
      if (query) {
        const hay = `${m.name} ${m.branch} ${m.dates} ${m.note} ${m.records || ""} ${m.environment || ""} ${m.gen}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `Mostrando ${filtered.length} de ${pool.length} fichas`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:2rem;text-align:center;background:var(--bg-surface);border:1px solid var(--rule-hairline);border-radius:8px;color:var(--ink-muted);">No se encontraron familiares con esos criterios de búsqueda. Prueba con otro apellido, localidad, oficio o limpia los filtros.</div>`;
      return;
    }

    grid.innerHTML = filtered.map((m, idx) => {
      const hasBio = Boolean(m.bioId && bioMap[m.bioId]);
      const recShort = m.records ? (m.records.length > 115 ? m.records.slice(0, 112) + "…" : m.records) : "";
      const envShort = m.environment ? (m.environment.length > 125 ? m.environment.slice(0, 122) + "…" : m.environment) : "";
      return `
        <article class="person-card" data-person-idx="${idx}" tabindex="0" role="button">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
            <span class="mono-code">${escapeHtml(m.gen)}</span>
            <div style="display:flex;gap:0.3rem;flex-wrap:wrap;">
              ${hasBio ? `<span class="badge badge-bio">📖 Biografía</span>` : ""}
              ${renderBadge(m.status)}
            </div>
          </div>
          <div class="person-card-name">${escapeHtml(m.name)}</div>
          <div class="person-card-sub">${escapeHtml(m.dates)} · <strong>${escapeHtml(m.branch)}</strong></div>
          <div class="person-card-notes">${escapeHtml(m.note)}</div>
          ${recShort ? `<div style="margin-top:0.25rem;padding-top:0.4rem;border-top:1px solid var(--rule-hairline);font-size:0.76rem;color:var(--ink-secondary);"><strong>Registros:</strong> ${escapeHtml(recShort)}</div>` : ""}
          ${envShort ? `<div style="font-size:0.76rem;color:var(--ink-muted);"><strong>Entorno:</strong> ${escapeHtml(envShort)}</div>` : ""}
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-person-idx]").forEach((card) => {
      card.addEventListener("click", () => {
        const person = filtered[Number(card.getAttribute("data-person-idx"))];
        if (person) openPersonModal(person);
      });
    });
  }

  /* 8. Homonimias y Hoja de Ruta Archivística */
  function renderHomonymsAndRoadmap() {
    const homEl = document.getElementById("homonyms-container");
    const roadEl = document.getElementById("roadmap-container");
    if (homEl) {
      homEl.innerHTML = DATA.homonyms.map((h) => `
        <div class="homonym-box">
          <h4>${escapeHtml(h.branch)}</h4>
          <p>${escapeHtml(h.items)}</p>
        </div>
      `).join("");
    }
    if (roadEl) {
      roadEl.innerHTML = DATA.roadmap.map((r) => `
        <div class="roadmap-step">
          <h4>${escapeHtml(r.step)}</h4>
          <p>${escapeHtml(r.detail)}</p>
        </div>
      `).join("");
    }
  }

  /* 9. Modal de Expediente y Biografía Individual */
  function openPersonModal(person) {
    const backdrop = document.getElementById("person-modal");
    const body = document.getElementById("person-modal-body");
    if (!backdrop || !body) return;

    const persp = DATA.perspectives[currentPerspective] || DATA.perspectives.hermanos;
    const genExplain = persp.genLabels[person.gen] || `Generación ${person.gen}`;
    const bio = person.bioId ? bioMap[person.bioId] : null;

    body.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;margin-bottom:0.65rem;padding-right:4.5rem;">
        <span class="mono-code">${escapeHtml(person.gen)}</span>
        <span class="badge badge-family">${escapeHtml(person.branch)}</span>
        ${renderBadge(person.status)}
        ${bio ? `<span class="badge badge-bio">📖 Biografía documentada</span>` : ""}
      </div>
      <h3 style="font-family:var(--font-display);font-size:1.95rem;line-height:1.15;margin:0 0 0.3rem;">${escapeHtml(person.name)}</h3>
      <p style="font-size:0.92rem;color:var(--ink-secondary);margin:0 0 0.85rem;"><strong>Fechas y localidad:</strong> ${escapeHtml(person.dates)}</p>

      <div style="padding:0.75rem 0.95rem;background:var(--bg-paper);border:1px solid var(--rule-hairline);border-radius:8px;margin-bottom:0.85rem;font-size:0.86rem;">
        <strong>Ubicación generacional actual:</strong> ${escapeHtml(genExplain)}
        ${person.role ? `<br><strong>Vínculo directo:</strong> ${escapeHtml(person.role)}` : ""}
      </div>

      <p style="font-family:var(--font-serif);font-size:1rem;line-height:1.68;color:var(--ink-primary);margin:0 0 0.5rem;">
        ${escapeHtml(person.note)}
      </p>

      ${person.records ? `
        <div class="modal-section-box">
          <div class="modal-section-label">Registros Documentales, Actas y Referencias</div>
          <div style="font-size:0.88rem;line-height:1.62;color:var(--ink-secondary);">${escapeHtml(person.records)}</div>
        </div>
      ` : ""}

      ${person.environment ? `
        <div class="modal-section-box">
          <div class="modal-section-label">Entorno Histórico, Cotidiano y Rasgos de Vida</div>
          <div style="font-family:var(--font-serif);font-size:0.95rem;line-height:1.68;color:var(--ink-primary);">${escapeHtml(person.environment)}</div>
        </div>
      ` : ""}

      ${bio ? `
        <div style="margin-top:1.15rem;padding-top:1.1rem;border-top:2px solid var(--rule-strong);">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
            <span class="editorial-kicker" style="margin:0;">Biografía Documentada Integral · ${escapeHtml(bio.subtitle)}</span>
            <button type="button" class="btn-secondary" id="modal-jump-bio-gallery" style="padding:0.35rem 0.75rem;font-size:0.78rem;">
              Abrir en Galería de Biografías ↗
            </button>
          </div>
          <div class="bio-traits-row">
            ${(bio.traits || []).map((t) => `<span class="bio-trait-chip">${escapeHtml(t)}</span>`).join("")}
          </div>
          ${bio.epigraph ? `<blockquote class="bio-epigraph">«${escapeHtml(bio.epigraph)}»</blockquote>` : ""}
          <div class="prose-editorial">
            ${(bio.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
          </div>
          ${(bio.milestones && bio.milestones.length) ? `
            <div class="bio-milestones">
              <div class="modal-section-label">Hitos Documentados</div>
              ${bio.milestones.map((m) => `
                <div class="bio-milestone-item">
                  <span class="mono-code">${escapeHtml(m.year)}</span>
                  <span style="color:var(--ink-secondary);">${escapeHtml(m.event)}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>
      ` : ""}
    `;

    const jumpBioBtn = document.getElementById("modal-jump-bio-gallery");
    if (jumpBioBtn && bio) {
      jumpBioBtn.addEventListener("click", () => {
        activeBioFilter = "all";
        activeBioId = bio.id;
        renderBiographiesSection();
        closePersonModal();
        const sec = document.getElementById("biografias");
        if (sec) sec.scrollIntoView({ behavior: "smooth" });
      });
    }

    backdrop.classList.add("open");
  }

  function closePersonModal() {
    const backdrop = document.getElementById("person-modal");
    if (backdrop) backdrop.classList.remove("open");
  }

  /* 10. Estudio de Imagen Interactiva del Árbol Genealógico Completo */
  function initVisualTreeStudio() {
    const viewport = document.getElementById("vtree-viewport");
    const stage = document.getElementById("vtree-stage");
    const inspector = document.getElementById("vtree-inspector");
    const searchInput = document.getElementById("vtree-search");
    const zoomLabel = document.getElementById("vtree-zoom-label");
    const flipBtn = document.getElementById("vtree-flip-btn");
    if (!viewport || !stage || !inspector) return;

    const ALL_PEOPLE = DATA.censusMembers.concat(DATA.supplementaryMembers);

    const BRANCH_COLORS = {
      nucleo: "var(--accent-terracotta)",
      rama1: "var(--accent-cypress)",
      rama2: "var(--accent-ochre)",
      rama3: "var(--accent-slate)",
      rama4: "var(--accent-terracotta)",
      rama5: "var(--accent-ochre)"
    };

    const STATUS_DOT = {
      confirmed: "var(--status-confirmed-fg)",
      family: "var(--status-family-fg)",
      pending: "var(--ink-muted)",
      new: "var(--accent-terracotta)"
    };

    /* 44 Nodos arquitectónicos sin solapamientos que cubren el 100% de las 273 fichas */
    const TREE_NODES = [
      // G0 (Copa — Nueva Generación)
      { id: "vn-g0-alf", gen: 0, cx: 430, dx: 340, w: 196, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Alfonso", line2: "n. 2011 · León, Gto.", line3: "1.er hijo de Alfonso Hdz. J.", match: ["Alfonso [Hernández]"] },
      { id: "vn-g0-art", gen: 0, cx: 665, dx: 590, w: 196, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Arturo", line2: "n. 2013 · León, Gto.", line3: "2.º hijo de Alfonso Hdz. J.", match: ["Arturo [Hernández]"] },
      { id: "vn-g0-ala", gen: 0, cx: 900, dx: 840, w: 196, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Alan", line2: "n. 2017 · León, Gto.", line3: "3.er hijo de Alfonso Hdz. J.", match: ["Alan [Hernández]"] },
      { id: "vn-g0-pat", gen: 0, cx: 1185, dx: 1120, w: 204, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Patricio Hdz. Ramírez", line2: "Siglo XXI · León", line3: "Hijo de Eduardo Hdz. J.", match: ["Patricio Hernández Ramírez"] },
      { id: "vn-g0-isa", gen: 0, cx: 1430, dx: 1370, w: 204, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Isabela Hdz. Ramírez", line2: "Siglo XXI · León", line3: "Hija de Eduardo Hdz. J.", match: ["Isabela Hernández Ramírez"] },

      // G1 (Hermanos Centrales + Colaterales G1)
      { id: "vn-g1-col1", gen: 1, cx: 340, dx: 0, w: 196, branchKey: "rama1", status: "pending", isDirect: false, directOnly: false, line1: "Miriam Gpe. Hdz. Rizo", line2: "León / Guanajuato", line3: "Colateral G1 Rama 1 (+1)", match: ["Miriam Guadalupe Hernández Rizo"] },
      { id: "vn-g1-alf", gen: 1, cx: 680, dx: 590, w: 210, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Alfonso Hernández Jiménez", line2: "León, Guanajuato", line3: "Núcleo Central · Padre de 3", match: ["Alfonso Hernández Jiménez"] },
      { id: "vn-g1-edu", gen: 1, cx: 980, dx: 860, w: 210, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Eduardo Hernández Jiménez", line2: "León, Guanajuato", line3: "Núcleo Central · Padre de 2", match: ["Eduardo Hernández Jiménez"] },
      { id: "vn-g1-ger", gen: 1, cx: 1280, dx: 1130, w: 210, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Gerardo Hernández Jiménez", line2: "León, Guanajuato", line3: "Hermano Central · León", match: ["Gerardo Hernández Jiménez"] },
      { id: "vn-g1-col3", gen: 1, cx: 1600, dx: 0, w: 196, branchKey: "rama3", status: "pending", isDirect: false, directOnly: false, line1: "Gabriela Camarena Padró", line2: "Bajío · Siglo XX", line3: "Colateral G1 Padró (+1)", match: ["Gabriela Camarena Padró"] },

      // G2 (Padres y Tíos / Primos G2)
      { id: "vn-g2-hrizzo", gen: 2, cx: 225, dx: 0, w: 204, branchKey: "rama1", status: "family", isDirect: false, directOnly: false, line1: "4 Hnos. Hernández Rizzo", line2: "Fco. Alfonso · Luz Ma.", line3: "Elia Pura · Patricia (Tíos)", filterFn: (m) => m.gen === "G2" && m.branchId === "rama1" && m.status === "family" },
      { id: "vn-g2-col1", gen: 2, cx: 480, dx: 0, w: 196, branchKey: "rama1", status: "pending", isDirect: false, directOnly: false, line1: "Colaterales Hdz. Rizo (5)", line2: "SCJN · HNDM · Gto.", line3: "Portadores G2 en verificación", filterFn: (m) => m.gen === "G2" && m.branchId === "rama1" && m.status === "pending" },
      { id: "vn-g2-alfhr", gen: 2, cx: 785, dx: 690, w: 212, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Alfonso Hernández Rizzo", line2: "n. 10 feb. 1949 · León", line3: "Padre · 5.º de 5 hermanos", match: ["Alfonso Hernández Rizzo"] },
      { id: "vn-g2-clarajh", gen: 2, cx: 1065, dx: 990, w: 212, branchKey: "nucleo", status: "family", isDirect: true, directOnly: true, line1: "Clara Helena Jiménez Hdz.", line2: "n. 29 ene. 1956 · León", line3: "Madre · 1.ª de 8 hermanos", match: ["Clara Helena Jiménez Hernández"] },
      { id: "vn-g2-jher", gen: 2, cx: 1365, dx: 0, w: 206, branchKey: "rama3", status: "family", isDirect: false, directOnly: false, line1: "7 Hnos. Jiménez Hernández", line2: "Ángeles · Guillermina · Ma. Eug.", line3: "Eduardo · Jorge · Alej. · Fco.", filterFn: (m) => m.gen === "G2" && m.branchId === "rama3" && m.status === "family" },
      { id: "vn-g2-primos", gen: 2, cx: 1665, dx: 0, w: 212, branchKey: "rama3", status: "confirmed", isDirect: false, directOnly: false, line1: "Primos y Colaterales G2 (16)", line2: "5 Padró Jiménez · 3 Ruiz Romero", line3: "6 Hdz./Mena · Lomelín · Mendoza", filterFn: (m) => m.gen === "G2" && ((m.branchId === "rama3" && m.status !== "family") || m.branchId === "rama4" || m.branchId === "rama5") },

      // G3 (4 Abuelos + Fratrías y Primos G3 — 8 columnas limpias)
      { id: "vn-g3-hleon", gen: 3, cx: 205, dx: 0, w: 192, branchKey: "rama1", status: "confirmed", isDirect: false, directOnly: false, line1: "7 Hnos. Hdz. León + 4 Guzmán", line2: "José Rafael (1907–95) · Catalina", line3: "Amelia · Juan Manuel (+11 G3)", filterFn: (m) => m.gen === "G3" && m.branchId === "rama1" && m.name !== "Alfonso Hernández León" },
      { id: "vn-g3-alfhl", gen: 3, cx: 425, dx: 420, w: 192, branchKey: "rama1", status: "confirmed", isDirect: true, directOnly: true, line1: "Alfonso Hernández León", line2: "mar. 1911 – † · León", line3: "Abuelo paterno (GQ12-MSF)", match: ["Alfonso Hernández León"] },
      { id: "vn-g3-puri", gen: 3, cx: 645, dx: 680, w: 192, branchKey: "rama2", status: "family", isDirect: true, directOnly: true, line1: "Purificación Rizo Hdz.", line2: "c. 1910–25 · Jesús María", line3: "Abuela paterna · 5 hijos", match: ["Purificación Rizo Hernández"] },
      { id: "vn-g3-rizo3", gen: 3, cx: 865, dx: 0, w: 192, branchKey: "rama2", status: "new", isDirect: false, directOnly: false, line1: "Antonio Hdz. Rizo y Rizo G3", line2: "Jesús María y Arandas", line3: "Músico ilustre + Rafael Rizo", filterFn: (m) => m.gen === "G3" && (m.branchId === "rama2" || m.name.includes("Antonio Hernández Rizo")) && m.name !== "Purificación Rizo Hernández" },
      { id: "vn-g3-guille", gen: 3, cx: 1085, dx: 0, w: 192, branchKey: "rama3", status: "confirmed", isDirect: false, directOnly: false, line1: "Guillermina Jiménez ⚭ Padró", line2: "1918–2014 (96a) + 5 Hnos.", line3: "+ 6 cuñados Padró Castro (12)", filterFn: (m) => m.gen === "G3" && ((m.branchId === "rama3" && (m.name.includes("Jiménez Ruiz") || m.name.includes("Padró")) && m.name !== "Eduardo Javier Jiménez Ruiz") || m.branchId === "afinidad") },
      { id: "vn-g3-edujr", gen: 3, cx: 1305, dx: 1020, w: 192, branchKey: "rama3", status: "family", isDirect: true, directOnly: true, line1: "Eduardo Javier Jiménez Ruiz", line2: "Guadalajara → León", line3: "Abuelo materno · 8 hijos", match: ["Eduardo Javier Jiménez Ruiz"] },
      { id: "vn-g3-anghm", gen: 3, cx: 1525, dx: 1280, w: 192, branchKey: "rama5", status: "family", isDirect: true, directOnly: true, line1: "Ma. Ángeles Hernández Mena", line2: "Siglo XX · León, Gto.", line3: "Abuela materna · 8 hijos", match: ["María de los Ángeles Hernández Mena"] },
      { id: "vn-g3-col345", gen: 3, cx: 1745, dx: 0, w: 192, branchKey: "rama4", status: "confirmed", isDirect: false, directOnly: false, line1: "Colaterales G3 (21 fichas)", line2: "6 Anaya Ruiz · 3 Lomelín", line3: "8 Tarré/Igartúa · 4 C. Baños", filterFn: (m) => m.gen === "G3" && ((m.branchId === "rama4") || (m.branchId === "rama5" && m.name !== "María de los Ángeles Hernández Mena") || (m.branchId === "rama3" && !m.name.includes("Jiménez Ruiz") && !m.name.includes("Padró"))) },

      // G4 (Bisabuelos + Tíos Bisabuelos Ilustres y Colaterales — 8 columnas limpias)
      { id: "vn-g4-juanhg", gen: 4, cx: 205, dx: 230, w: 192, branchKey: "rama1", status: "confirmed", isDirect: true, directOnly: true, line1: "Juan Hernández Gascón", line2: "1885 S. Miguel – 1948 León", line3: "Bisabuelo · Abastos y Agrarismo", match: ["Juan Hernández Gascón"] },
      { id: "vn-g4-fern", gen: 4, cx: 425, dx: 460, w: 192, branchKey: "rama1", status: "confirmed", isDirect: true, directOnly: true, line1: "Fernanda León + 11 Hnos. H.G.", line2: "n. 1887 León · +Pistas Gascón", line3: "Bisabuela + Fratría G4 Rama 1", filterFn: (m) => m.gen === "G4" && (m.branchId === "rama1" || (m.branchId === "pistas2026" && m.name.includes("Gascón"))) && m.name !== "Juan Hernández Gascón" },
      { id: "vn-g4-rizo4", gen: 4, cx: 645, dx: 690, w: 192, branchKey: "rama2", status: "pending", isDirect: true, directOnly: true, line1: "Padres y Cohorte Rizo G4", line2: "Jesús María, Jal. → León", line3: "Apolonio · Refugio · Porfirio (12)", filterFn: (m) => m.gen === "G4" && (m.branchId === "rama2" || (m.branchId === "pistas2026" && m.name.includes("Rizo"))) },
      { id: "vn-g4-orozco", gen: 4, cx: 865, dx: 0, w: 192, branchKey: "rama3", status: "pending", isDirect: false, directOnly: false, line1: "Mons. Fco. Orozco y Jiménez", line2: "1864–1936 «El Chamula»", line3: "+ Tarré · La Noria · Arce (36 G4)", filterFn: (m) => m.gen === "G4" && m.branchId === "rama3" && m.name !== "Pedro María Jiménez López" },
      { id: "vn-g4-pedrom", gen: 4, cx: 1085, dx: 950, w: 192, branchKey: "rama3", status: "confirmed", isDirect: true, directOnly: true, line1: "Pedro María Jiménez López", line2: "c. 1892/93 Zamora – † León", line3: "Bisabuelo materno (LBRD-YWG)", match: ["Pedro María Jiménez López"] },
      { id: "vn-g4-aurerg", gen: 4, cx: 1305, dx: 1180, w: 192, branchKey: "rama4", status: "confirmed", isDirect: true, directOnly: true, line1: "Aurelia Ruiz Galindo", line2: "1895 Guadalajara – 1968", line3: "Bisabuela materna · 3.ª de 18", match: ["Aurelia Ruiz Galindo"] },
      { id: "vn-g4-gabriel", gen: 4, cx: 1525, dx: 0, w: 192, branchKey: "rama4", status: "confirmed", isDirect: false, directOnly: false, line1: "Gabriel Ruiz + 16 Hnos. R.G.", line2: "1908–1999 «Melodista América»", line3: "Alfonso (96a) · Ma. Luisa (+24 G4)", filterFn: (m) => m.gen === "G4" && m.branchId === "rama4" && m.name !== "Aurelia Ruiz Galindo" },
      { id: "vn-g4-chon", gen: 4, cx: 1745, dx: 1450, w: 192, branchKey: "rama5", status: "family", isDirect: true, directOnly: true, line1: "«Papá Chon» ⚭ «Mamá Angelita»", line2: "6 fincas 1918 · Licencia #15", line3: "Bisabuelos + Arandas/Padró (9)", filterFn: (m) => m.gen === "G4" && (m.branchId === "rama5" || m.branchId === "afinidad") },

      // G5 (Tatarabuelos y Haciendas — 7 columnas limpias)
      { id: "vn-g5-juanref", gen: 5, cx: 225, dx: 345, w: 204, branchKey: "rama1", status: "confirmed", isDirect: true, directOnly: true, line1: "Juan Hernández ⚭ Ma. Refugio", line2: "c. 1860 y 1864 · S. Miguel Alto", line3: "Tatarabuelos · 12 hijos (GQ12)", match: ["Juan Hernández", "María Refugio Gazcón"] },
      { id: "vn-g5-teod", gen: 5, cx: 470, dx: 0, w: 200, branchKey: "rama1", status: "pending", isDirect: false, directOnly: false, line1: "Teodoro Gascón ⚭ J. Rocha", line2: "n. 1851 · San Miguel el Alto", line3: "Rama colateral Gascón (G5)", match: ["José Teodoro Gascón", "Joaquina Rocha"] },
      { id: "vn-g5-rizo5", gen: 5, cx: 715, dx: 0, w: 200, branchKey: "rama2", status: "pending", isDirect: false, directOnly: false, line1: "José Ma. Rizo Sevilla y G5", line2: "n. 1845 · Jesús María, Jal.", line3: "+ Antonio Rizo · Cos y León (3)", filterFn: (m) => m.gen === "G5" && m.branchId === "rama2" },
      { id: "vn-g5-pedroa", gen: 5, cx: 965, dx: 950, w: 210, branchKey: "rama3", status: "confirmed", isDirect: true, directOnly: true, line1: "Don Pedro A. Jiménez ⚭ Ana Ma.", line2: "1856/57 · Hda. La Tepuza", line3: "Tatarabuelos · Irrigación 1908", match: ["Don Pedro A. Jiménez", "[Ana] María López [Valencia]"] },
      { id: "vn-g5-noria", gen: 5, cx: 1215, dx: 0, w: 204, branchKey: "rama3", status: "pending", isDirect: false, directOnly: false, line1: "La Noria y Zurumuato (11 G5)", line2: "Epifanio Jiménez · Markassuza", line3: "Clara Jiménez · Padres Orozco", filterFn: (m) => m.gen === "G5" && m.branchId === "rama3" && m.name !== "Don Pedro A. Jiménez" && m.name !== "[Ana] María López [Valencia]" },
      { id: "vn-g5-rosalio", gen: 5, cx: 1465, dx: 1280, w: 208, branchKey: "rama4", status: "confirmed", isDirect: true, directOnly: true, line1: "Rosalío Ruiz ⚭ Aurelia Galindo", line2: "1867–1934 · Boda 1891 Gdl.", line3: "Hda. Ojo de Agua · 18 hijos", match: ["Rosalío Ruiz Barrera", "Aurelia Galindo González"] },
      { id: "vn-g5-mena5", gen: 5, cx: 1720, dx: 0, w: 204, branchKey: "rama5", status: "pending", isDirect: false, directOnly: false, line1: "Gregorio Mena (Acosta 87)", line2: "León 1917–19 + 21 Galindo G5", line3: "Gumersindo Mena · Padró Cueto", filterFn: (m) => m.gen === "G5" && (m.branchId === "rama5" || m.branchId === "afinidad" || (m.branchId === "rama4" && m.status === "pending")) },

      // G6 (4.° Abuelos — 6 columnas limpias)
      { id: "vn-g6-cosme", gen: 6, cx: 250, dx: 0, w: 208, branchKey: "rama1", status: "pending", isDirect: false, directOnly: false, line1: "José Cosme Hernández Gascón", line2: "n. 1794 · Arandas, Jal.", line3: "Eslabón virreinal Hdz. Gascón", match: ["José Cosme Hernández Gascón"] },
      { id: "vn-g6-fcorizo", gen: 6, cx: 545, dx: 0, w: 212, branchKey: "rama2", status: "pending", isDirect: false, directOnly: false, line1: "Francisco Rizo Hdz. ⚭ Sevilla", line2: "n. 1820 · Jesús María (PSZB)", line3: "+ José Antonio Rizo (3 G6)", filterFn: (m) => m.gen === "G6" && m.branchId === "rama2" },
      { id: "vn-g6-jver", gen: 6, cx: 865, dx: 0, w: 216, branchKey: "rama3", status: "pending", isDirect: false, directOnly: false, line1: "Ignacio Jiménez Béjar ⚭ Mariana", line2: "+ 9 Hijos Jiménez Verduzco", line3: "Zamora y Tangancícuaro (14 G6)", filterFn: (m) => m.gen === "G6" && m.branchId === "rama3" },
      { id: "vn-g6-jfgal", gen: 6, cx: 1185, dx: 1280, w: 216, branchKey: "rama4", status: "confirmed", isDirect: true, directOnly: true, line1: "José Fco. Gutiérrez Galindo", line2: "⚭ Atanasia González · Gdl.", line3: "4.° abuelos confirmados (9X38)", match: ["José Francisco Gutiérrez Galindo García", "Atanasia González"] },
      { id: "vn-g6-vicgal", gen: 6, cx: 1485, dx: 0, w: 212, branchKey: "rama4", status: "pending", isDirect: false, directOnly: false, line1: "Vicente y J. Refugio Galindo", line2: "1824 y 1828 · Atotonilquillo", line3: "Tronco Mexicaltzingo (4 G6)", filterFn: (m) => m.gen === "G6" && m.branchId === "rama4" && m.status === "pending" },
      { id: "vn-g6-fmena", gen: 6, cx: 1750, dx: 0, w: 196, branchKey: "rama5", status: "pending", isDirect: false, directOnly: false, line1: "Francisca Mena Sánchez", line2: "n. 1809 · Guanajuato", line3: "Antecedente Mena Sánchez", match: ["Francisca Mena Sánchez"] },

      // G7 (5.° y 6.° Abuelos Virreinales s. XVIII — 5 columnas limpias)
      { id: "vn-g7-gamino", gen: 7, cx: 280, dx: 345, w: 230, branchKey: "rama1", status: "pending", isDirect: true, directOnly: true, line1: "Joseph Julián Hdz. Gamiño", line2: "⚭ Ma. Antonia Gascón (1776)", line3: "15 hijos · Cofundadores Arandas", match: ["José Julián Hernández Gamiño", "María Antonia Gascón Vásquez"] },
      { id: "vn-g7-rizo7", gen: 7, cx: 630, dx: 0, w: 216, branchKey: "rama2", status: "pending", isDirect: false, directOnly: false, line1: "José Ma. y J. Gregorio Rizo", line2: "c. 1755 y 1761 · Arandas", line3: "Tronco colonial Rizo en Altos", filterFn: (m) => m.gen === "G7" && m.branchId === "rama2" },
      { id: "vn-g7-maciel", gen: 7, cx: 980, dx: 0, w: 224, branchKey: "rama3", status: "pending", isDirect: false, directOnly: false, line1: "José Fco. Jiménez Maciel", line2: "⚭ Ma. Francisca Béjar · s. XVIII", line3: "Raíz colonial en Zamora", filterFn: (m) => m.gen === "G7" && m.branchId === "rama3" },
      { id: "vn-g7-fcogal", gen: 7, cx: 1345, dx: 1280, w: 224, branchKey: "rama4", status: "pending", isDirect: true, directOnly: true, line1: "Francisco Galindo ⚭ C. García", line2: "c. 1795–1800 · Atotonilquillo", line3: "Raíz Galindo García (sanchiz)", match: ["Francisco Galindo", "Carmen García"] },
      { id: "vn-g7-jmena", gen: 7, cx: 1700, dx: 0, w: 216, branchKey: "rama5", status: "pending", isDirect: false, directOnly: false, line1: "Ma. Josepha Mena Sánchez", line2: "n. 1779 · Guanajuato", line3: "Raíz virreinal Mena Sánchez", match: ["Ma. Josepha del Rosario Mena Sánchez"] }
    ];

    /* Uniones matrimoniales entre tarjetas contiguas */
    const MARRIAGES = [
      { id: "mar-g2", gen: 2, left: "vn-g2-alfhr", right: "vn-g2-clarajh", branchKey: "nucleo", directOnly: true },
      { id: "mar-g3-pat", gen: 3, left: "vn-g3-alfhl", right: "vn-g3-puri", branchKey: "rama1", directOnly: true },
      { id: "mar-g3-mat", gen: 3, left: "vn-g3-edujr", right: "vn-g3-anghm", branchKey: "rama3", directOnly: true },
      { id: "mar-g4-r1", gen: 4, left: "vn-g4-juanhg", right: "vn-g4-fern", branchKey: "rama1", directOnly: true },
      { id: "mar-g4-r34", gen: 4, left: "vn-g4-pedrom", right: "vn-g4-aurerg", branchKey: "rama3", directOnly: true }
    ];

    /* Enlaces genealógicos padre/unión -> hijo */
    const EDGES = [
      // G1 -> G0
      { from: "vn-g1-alf", to: "vn-g0-alf", branchKey: "nucleo", directOnly: true },
      { from: "vn-g1-alf", to: "vn-g0-art", branchKey: "nucleo", directOnly: true },
      { from: "vn-g1-alf", to: "vn-g0-ala", branchKey: "nucleo", directOnly: true },
      { from: "vn-g1-edu", to: "vn-g0-pat", branchKey: "nucleo", directOnly: true },
      { from: "vn-g1-edu", to: "vn-g0-isa", branchKey: "nucleo", directOnly: true },
      // G2 -> G1
      { from: "mar-g2", to: "vn-g1-alf", branchKey: "nucleo", directOnly: true },
      { from: "mar-g2", to: "vn-g1-edu", branchKey: "nucleo", directOnly: true },
      { from: "mar-g2", to: "vn-g1-ger", branchKey: "nucleo", directOnly: true },
      { from: "vn-g2-col1", to: "vn-g1-col1", branchKey: "rama1", directOnly: false },
      { from: "vn-g2-primos", to: "vn-g1-col3", branchKey: "rama3", directOnly: false },
      // G3 -> G2
      { from: "mar-g3-pat", to: "vn-g2-alfhr", branchKey: "rama1", directOnly: true },
      { from: "mar-g3-pat", to: "vn-g2-hrizzo", branchKey: "rama1", directOnly: false },
      { from: "mar-g3-mat", to: "vn-g2-clarajh", branchKey: "rama3", directOnly: true },
      { from: "mar-g3-mat", to: "vn-g2-jher", branchKey: "rama3", directOnly: false },
      { from: "vn-g3-guille", to: "vn-g2-primos", branchKey: "rama3", directOnly: false },
      // G4 -> G3
      { from: "mar-g4-r1", to: "vn-g3-alfhl", branchKey: "rama1", directOnly: true },
      { from: "mar-g4-r1", to: "vn-g3-hleon", branchKey: "rama1", directOnly: false },
      { from: "vn-g4-rizo4", to: "vn-g3-puri", branchKey: "rama2", directOnly: true },
      { from: "vn-g4-rizo4", to: "vn-g3-rizo3", branchKey: "rama2", directOnly: false },
      { from: "mar-g4-r34", to: "vn-g3-edujr", branchKey: "rama3", directOnly: true },
      { from: "mar-g4-r34", to: "vn-g3-guille", branchKey: "rama3", directOnly: false },
      { from: "vn-g4-gabriel", to: "vn-g3-col345", branchKey: "rama4", directOnly: false },
      { from: "vn-g4-chon", to: "vn-g3-anghm", branchKey: "rama5", directOnly: true },
      // G5 -> G4
      { from: "vn-g5-juanref", to: "vn-g4-juanhg", branchKey: "rama1", directOnly: true },
      { from: "vn-g5-teod", to: "vn-g4-fern", branchKey: "rama1", directOnly: false },
      { from: "vn-g5-rizo5", to: "vn-g4-rizo4", branchKey: "rama2", directOnly: false },
      { from: "vn-g5-pedroa", to: "vn-g4-pedrom", branchKey: "rama3", directOnly: true },
      { from: "vn-g5-noria", to: "vn-g4-orozco", branchKey: "rama3", directOnly: false },
      { from: "vn-g5-rosalio", to: "vn-g4-aurerg", branchKey: "rama4", directOnly: true },
      { from: "vn-g5-rosalio", to: "vn-g4-gabriel", branchKey: "rama4", directOnly: false },
      { from: "vn-g5-mena5", to: "vn-g4-chon", branchKey: "rama5", directOnly: false },
      // G6 -> G5
      { from: "vn-g6-cosme", to: "vn-g5-juanref", branchKey: "rama1", directOnly: false },
      { from: "vn-g6-fcorizo", to: "vn-g5-rizo5", branchKey: "rama2", directOnly: false },
      { from: "vn-g6-jver", to: "vn-g5-pedroa", branchKey: "rama3", directOnly: false },
      { from: "vn-g6-jver", to: "vn-g5-noria", branchKey: "rama3", directOnly: false },
      { from: "vn-g6-jfgal", to: "vn-g5-rosalio", branchKey: "rama4", directOnly: true },
      { from: "vn-g6-vicgal", to: "vn-g5-mena5", branchKey: "rama4", directOnly: false },
      { from: "vn-g6-fmena", to: "vn-g5-mena5", branchKey: "rama5", directOnly: false },
      // G7 -> G6
      { from: "vn-g7-gamino", to: "vn-g6-cosme", branchKey: "rama1", directOnly: false },
      { from: "vn-g7-gamino", to: "vn-g5-juanref", branchKey: "rama1", directOnly: true },
      { from: "vn-g7-rizo7", to: "vn-g6-fcorizo", branchKey: "rama2", directOnly: false },
      { from: "vn-g7-maciel", to: "vn-g6-jver", branchKey: "rama3", directOnly: false },
      { from: "vn-g7-fcogal", to: "vn-g6-jfgal", branchKey: "rama4", directOnly: true },
      { from: "vn-g7-fcogal", to: "vn-g6-vicgal", branchKey: "rama4", directOnly: false },
      { from: "vn-g7-jmena", to: "vn-g6-fmena", branchKey: "rama5", directOnly: false }
    ];

    /* Resolver miembros de cada nodo */
    TREE_NODES.forEach((n) => {
      if (n.match) {
        n.members = ALL_PEOPLE.filter((m) => n.match.includes(m.name));
      } else if (n.filterFn) {
        n.members = ALL_PEOPLE.filter(n.filterFn);
      } else {
        n.members = [];
      }
    });

    let vMode = "monumental"; // monumental | rueda | directo
    let rootsAtBottom = true;
    let selectedId = "vn-g4-juanhg";
    let selectedWheelIdx = 13; // Juan Hernández Gascón por defecto en rueda
    let searchTerm = "";
    let scale = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;

    function applyTransform() {
      stage.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
      if (zoomLabel) zoomLabel.textContent = `${Math.round(scale * 100)}%`;
    }

    function resetZoom() {
      scale = 1;
      panX = 0;
      panY = 0;
      applyTransform();
    }

    function getConnectedSet(startNodeId, activeNodes, activeEdges, activeMarriages) {
      const nodeSet = new Set([startNodeId]);
      const edgeSet = new Set();
      const marByNode = {};
      activeMarriages.forEach((m) => {
        marByNode[m.left] = m.id;
        marByNode[m.right] = m.id;
      });

      // Subir hacia descendencia (hijos) y bajar hacia raíces (ancestros)
      let changed = true;
      while (changed) {
        changed = false;
        activeEdges.forEach((e, idx) => {
          const fromMar = activeMarriages.find((m) => m.id === e.from);
          const parentHit = fromMar
            ? (nodeSet.has(fromMar.left) || nodeSet.has(fromMar.right))
            : nodeSet.has(e.from);
          if (parentHit && nodeSet.has(e.to)) {
            edgeSet.add(idx);
          }
        });
        // Trazar ancestros del nodo seleccionado
        activeEdges.forEach((e, idx) => {
          if (nodeSet.has(e.to)) {
            const fromMar = activeMarriages.find((m) => m.id === e.from);
            if (fromMar) {
              if (!nodeSet.has(fromMar.left)) { nodeSet.add(fromMar.left); changed = true; }
              if (!nodeSet.has(fromMar.right)) { nodeSet.add(fromMar.right); changed = true; }
              edgeSet.add(idx);
            } else if (!nodeSet.has(e.from)) {
              nodeSet.add(e.from);
              edgeSet.add(idx);
              changed = true;
            }
          }
        });
      }
      // También iluminar hijos directos inmediatos del seleccionado
      activeEdges.forEach((e, idx) => {
        const fromMar = activeMarriages.find((m) => m.id === e.from);
        const isParent = fromMar ? (fromMar.left === startNodeId || fromMar.right === startNodeId) : (e.from === startNodeId);
        if (isParent) {
          nodeSet.add(e.to);
          edgeSet.add(idx);
        }
      });

      return { nodeSet, edgeSet };
    }

    function trunc(str, max) {
      const s = String(str || "");
      return s.length > max ? s.slice(0, max - 1) + "…" : s;
    }

    function buildTreeSvg(isDirectMode) {
      const W = isDirectMode ? 1680 : 1920;
      const H = 1350;
      const ROW_BASE = [172, 308, 446, 586, 726, 868, 1010, 1152];
      const rowY = (g) => rootsAtBottom ? ROW_BASE[g] : ROW_BASE[7 - g];

      const activeNodes = TREE_NODES.filter((n) => !isDirectMode || n.directOnly);
      const nodeMap = Object.fromEntries(activeNodes.map((n) => [n.id, n]));
      const activeMarriages = MARRIAGES.filter((m) => (!isDirectMode || m.directOnly) && nodeMap[m.left] && nodeMap[m.right]);
      const activeEdges = EDGES.filter((e) => {
        if (isDirectMode && !e.directOnly) return false;
        const hasFrom = nodeMap[e.from] || activeMarriages.some((m) => m.id === e.from);
        return hasFrom && Boolean(nodeMap[e.to]);
      });

      const getX = (n) => isDirectMode ? n.dx : n.cx;
      const q = searchTerm.trim().toLowerCase();

      let conn = null;
      if (selectedId && nodeMap[selectedId] && !q) {
        conn = getConnectedSet(selectedId, activeNodes, activeEdges, activeMarriages);
      }

      // Silueta botánica orgánica de fondo (copa y raíces)
      const trunkTopY = rootsAtBottom ? 150 : 1170;
      const trunkMidY = rootsAtBottom ? 450 : 870;
      const rootsY = rootsAtBottom ? 1235 : 135;
      const canopyCy = rootsAtBottom ? 255 : 1065;
      const trunkX = isDirectMode ? 840 : 930;

      const botanicalBg = `
        <g opacity="0.09" pointer-events="none">
          <ellipse cx="${trunkX}" cy="${canopyCy}" rx="${isDirectMode ? 620 : 720}" ry="165" fill="var(--accent-cypress)" />
          <ellipse cx="${trunkX - 240}" cy="${canopyCy + (rootsAtBottom ? 45 : -45)}" rx="390" ry="120" fill="var(--accent-ochre)" />
          <ellipse cx="${trunkX + 250}" cy="${canopyCy + (rootsAtBottom ? 45 : -45)}" rx="410" ry="120" fill="var(--accent-terracotta)" />
          <path d="M ${trunkX - 28} ${trunkMidY} C ${trunkX - 18} ${(trunkTopY + trunkMidY) / 2}, ${trunkX - 12} ${trunkTopY}, ${trunkX} ${trunkTopY}
                   C ${trunkX + 12} ${trunkTopY}, ${trunkX + 18} ${(trunkTopY + trunkMidY) / 2}, ${trunkX + 28} ${trunkMidY} Z" fill="var(--ink-primary)" />
          <path d="M ${trunkX} ${trunkMidY} C ${trunkX - 260} ${(trunkMidY + rootsY) / 2}, 320 ${(trunkMidY + rootsY) / 2}, 260 ${rootsY}" fill="none" stroke="var(--ink-primary)" stroke-width="18" stroke-linecap="round" />
          <path d="M ${trunkX} ${trunkMidY} C ${trunkX - 120} ${(trunkMidY + rootsY) / 2}, 620 ${(trunkMidY + rootsY) / 2}, 600 ${rootsY}" fill="none" stroke="var(--ink-primary)" stroke-width="13" stroke-linecap="round" />
          <path d="M ${trunkX} ${trunkMidY} C ${trunkX + 20} ${(trunkMidY + rootsY) / 2}, 970 ${(trunkMidY + rootsY) / 2}, 970 ${rootsY}" fill="none" stroke="var(--ink-primary)" stroke-width="15" stroke-linecap="round" />
          <path d="M ${trunkX} ${trunkMidY} C ${trunkX + 180} ${(trunkMidY + rootsY) / 2}, 1340 ${(trunkMidY + rootsY) / 2}, 1360 ${rootsY}" fill="none" stroke="var(--ink-primary)" stroke-width="15" stroke-linecap="round" />
          ${!isDirectMode ? `<path d="M ${trunkX} ${trunkMidY} C ${trunkX + 310} ${(trunkMidY + rootsY) / 2}, 1660 ${(trunkMidY + rootsY) / 2}, 1710 ${rootsY}" fill="none" stroke="var(--ink-primary)" stroke-width="13" stroke-linecap="round" />` : ""}
        </g>
      `;

      // Guías horizontales por generación
      const genNames = [
        "G0 · 2011–Hoy", "G1 · Núcleo", "G2 · Padres/Tíos", "G3 · Abuelos",
        "G4 · Bisabuelos", "G5 · Tatarabuelos", "G6 · 4.° Abuelos", "G7 · Siglo XVIII"
      ];
      const genGuides = [0, 1, 2, 3, 4, 5, 6, 7].map((g) => {
        const y = rowY(g);
        return `
          <line x1="104" y1="${y}" x2="${W - 34}" y2="${y}" stroke="var(--rule-hairline)" stroke-width="1" stroke-dasharray="4 6" />
          <rect x="28" y="${y - 14}" width="72" height="28" rx="6" fill="var(--bg-elevated)" stroke="var(--rule-hairline)" />
          <text x="64" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink-secondary)">G${g}</text>
        `;
      }).join("");

      // Coordenadas de medallones matrimoniales
      const marCoords = {};
      const marriagesSvg = activeMarriages.map((m) => {
        const L = nodeMap[m.left];
        const R = nodeMap[m.right];
        const lx = getX(L) + L.w / 2;
        const rx = getX(R) - R.w / 2;
        const mx = (lx + rx) / 2;
        const my = rowY(m.gen);
        marCoords[m.id] = { x: mx, y: my };
        const col = BRANCH_COLORS[m.branchKey] || "var(--accent-terracotta)";
        return `
          <g>
            <line x1="${lx}" y1="${my}" x2="${rx}" y2="${my}" stroke="${col}" stroke-width="2.6" />
            <circle cx="${mx}" cy="${my}" r="11" fill="var(--bg-surface)" stroke="${col}" stroke-width="2" />
            <text x="${mx}" y="${my + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${col}">⚭</text>
          </g>
        `;
      }).join("");

      // Ramas curvas Bézier
      const cardH = 68;
      const edgesSvg = activeEdges.map((e, idx) => {
        const child = nodeMap[e.to];
        let x1, y1;
        if (marCoords[e.from]) {
          x1 = marCoords[e.from].x;
          y1 = marCoords[e.from].y + (rootsAtBottom ? -11 : 11);
        } else {
          const par = nodeMap[e.from];
          x1 = getX(par);
          y1 = rowY(par.gen) + (rootsAtBottom ? -cardH / 2 : cardH / 2);
        }
        const x2 = getX(child);
        const y2 = rowY(child.gen) + (rootsAtBottom ? cardH / 2 : -cardH / 2);
        const midY = (y1 + y2) / 2;
        const col = BRANCH_COLORS[e.branchKey] || "var(--accent-terracotta)";
        let cls = "vtree-edge";
        if (conn) {
          cls += conn.edgeSet.has(idx) ? " highlighted" : " dimmed";
        }
        return `<path class="${cls}" d="M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${e.directOnly ? "2.4" : "1.6"}" ${e.directOnly ? "" : 'stroke-dasharray="5 4"'} opacity="${e.directOnly ? "0.82" : "0.55"}" />`;
      }).join("");

      // Tarjetas de nodos
      const nodesSvg = activeNodes.map((n) => {
        const cx = getX(n);
        const cy = rowY(n.gen);
        const x = cx - n.w / 2;
        const y = cy - cardH / 2;
        const col = BRANCH_COLORS[n.branchKey] || "var(--accent-terracotta)";
        const dotCol = STATUS_DOT[n.status] || "var(--ink-muted)";
        const isSel = n.id === selectedId;

        let matchHit = false;
        if (q) {
          const hay = `${n.line1} ${n.line2} ${n.line3} ${n.members.map((m) => m.name + " " + m.dates + " " + m.note).join(" ")}`.toLowerCase();
          matchHit = hay.includes(q);
        }

        let groupCls = "vtree-node-group";
        if (isSel || matchHit) groupCls += " selected";
        else if (q && !matchHit) groupCls += " dimmed";
        else if (conn && !conn.nodeSet.has(n.id)) groupCls += " dimmed";

        const maxChars = n.w >= 210 ? 27 : 24;
        const countBadge = n.members.length > 1 ? ` · ${n.members.length}` : "";

        return `
          <g class="${groupCls}" data-vnode-id="${escapeHtml(n.id)}" role="button" tabindex="0">
            <rect class="vtree-card-rect" x="${x}" y="${y}" width="${n.w}" height="${cardH}" rx="9"
              fill="var(--bg-surface)"
              stroke="${isSel || matchHit ? col : (n.isDirect ? col : "var(--rule-strong)")}"
              stroke-width="${isSel || matchHit ? "3" : (n.isDirect ? "1.9" : "1.2")}"
              ${n.isDirect ? "" : 'stroke-dasharray="4 3"'} />
            <rect x="${x}" y="${y}" width="${n.w}" height="6" rx="3" fill="${col}" opacity="${n.isDirect ? "0.95" : "0.45"}" />
            <circle cx="${x + 12}" cy="${y + 19}" r="4.2" fill="${dotCol}" />
            <text x="${x + 21}" y="${y + 23}" font-size="13" font-weight="700" fill="var(--ink-primary)">${escapeHtml(trunc(n.line1, maxChars))}</text>
            <text x="${x + 12}" y="${y + 41}" font-size="12" fill="var(--ink-secondary)">${escapeHtml(trunc(n.line2, maxChars + 3))}</text>
            <text x="${x + 12}" y="${y + 57}" font-size="12" font-weight="500" fill="var(--ink-muted)">${escapeHtml(trunc(n.line3 + countBadge, maxChars + 4))}</text>
          </g>
        `;
      }).join("");

      // Leyenda superior de ramas
      const legendItems = [
        ["Núcleo Central (León)", "var(--accent-terracotta)"],
        ["Rama 1: Hernández-Gascón", "var(--accent-cypress)"],
        ["Rama 2: Rizo-Hernández", "var(--accent-ochre)"],
        ["Rama 3: Jiménez / La Tepuza", "var(--accent-slate)"],
        ["Rama 4: Ruiz-Galindo", "var(--accent-terracotta)"],
        ["Rama 5: Hernández-Mena", "var(--accent-ochre)"]
      ];
      const legendStart = (W - 1480) / 2;
      const legendSvg = legendItems.map(([lbl, c], i) => {
        const lx = legendStart + i * 248;
        return `
          <g transform="translate(${lx}, 98)">
            <rect x="0" y="-11" width="12" height="12" rx="3" fill="${c}" />
            <text x="18" y="0" font-size="12" font-weight="600" fill="var(--ink-secondary)">${escapeHtml(lbl)}</text>
          </g>
        `;
      }).join("");

      const modeTitle = isDirectMode
        ? "PEDIGRÍ DE ASCENDENCIA DIRECTA — FAMILIA HERNÁNDEZ JIMÉNEZ (G7 A G0)"
        : "ÁRBOL GENEALÓGICO E HISTÓRICO INTEGRAL — FAMILIA HERNÁNDEZ JIMÉNEZ (273 FICHAS)";

      return `
        <svg id="vtree-active-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(modeTitle)}">
          <rect x="0" y="0" width="${W}" height="${H}" fill="var(--bg-paper)" />
          <rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="none" stroke="var(--rule-strong)" stroke-width="2" />
          <rect x="22" y="22" width="${W - 44}" height="${H - 44}" rx="12" fill="none" stroke="var(--rule-hairline)" stroke-width="1" />

          <!-- Cartela de Título -->
          <text x="${W / 2}" y="54" text-anchor="middle" font-size="21" font-weight="700" letter-spacing="1.2" fill="var(--ink-primary)">${escapeHtml(modeTitle)}</text>
          <text x="${W / 2}" y="76" text-anchor="middle" font-size="13" fill="var(--ink-secondary)">Convergencia en León, Guanajuato · Raíces en Los Altos de Jalisco, Guadalajara y Norte de Michoacán (c. 1753 – Siglo XXI)</text>
          ${legendSvg}
          <line x1="36" y1="114" x2="${W - 36}" y2="114" stroke="var(--rule-hairline)" stroke-width="1" />

          ${botanicalBg}
          ${genGuides}
          ${edgesSvg}
          ${marriagesSvg}
          ${nodesSvg}

          <!-- Pie de Lámina -->
          <text x="${W / 2}" y="${H - 36}" text-anchor="middle" font-size="12" fill="var(--ink-muted)">
            Línea continua: Tronco de sangre directo · Línea punteada: Fratrías y ramas colaterales · ⚭ Enlace matrimonial · Haz clic en cualquier tarjeta para inspeccionar integrantes y abrir su biografía
          </text>
        </svg>
      `;
    }

    /* Modalidad 2: Rueda / Abanico Genealógico de las 273 Personas (1 nodo interactivo por persona) */
    function buildWheelSvg() {
      const S = 1240;
      const CX = 620;
      const CY = 620;
      const SECTORS = [
        { key: "nucleo", label: "Núcleo Central (10)", a0: -18, a1: 18, color: "var(--accent-terracotta)", filter: (m) => m.branchId === "nucleo" },
        { key: "rama1", label: "Rama 1: Hdz.-Gascón (42)", a0: 18, a1: 76, color: "var(--accent-cypress)", filter: (m) => m.branchId === "rama1" || (m.branchId === "pistas2026" && m.name.includes("Gascón")) },
        { key: "rama2", label: "Rama 2: Rizo-Hdz. (23)", a0: 76, a1: 118, color: "var(--accent-ochre)", filter: (m) => m.branchId === "rama2" || (m.branchId === "pistas2026" && m.name.includes("Rizo")) },
        { key: "rama3", label: "Rama 3: Jiménez / Tepuza + Padró (104)", a0: 118, a1: 228, color: "var(--accent-slate)", filter: (m) => m.branchId === "rama3" || m.branchId === "afinidad" },
        { key: "rama4", label: "Rama 4: Ruiz-Galindo (69)", a0: 228, a1: 308, color: "var(--accent-terracotta)", filter: (m) => m.branchId === "rama4" },
        { key: "rama5", label: "Rama 5: Hdz.-Mena (25)", a0: 308, a1: 342, color: "var(--accent-ochre)", filter: (m) => m.branchId === "rama5" }
      ];

      const RINGS = [106, 158, 210, 264, 320, 376, 432, 488];
      const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
      const q = searchTerm.trim().toLowerCase();

      // Anillos generacionales
      const ringsSvg = RINGS.map((r, g) => `
        <circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="var(--rule-hairline)" stroke-width="1" stroke-dasharray="3 5" />
        <rect x="${CX - 18}" y="${CY - r - 10}" width="36" height="20" rx="5" fill="var(--bg-surface)" stroke="var(--rule-hairline)" />
        <text x="${CX}" y="${CY - r + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink-secondary)">G${g}</text>
      `).join("");

      // Divisiones y títulos de sector
      const sectorsSvg = SECTORS.map((sec) => {
        const rIn = 84;
        const rOut = 516;
        const rad0 = toRad(sec.a0);
        const radMid = toRad((sec.a0 + sec.a1) / 2);
        const lx1 = CX + rIn * Math.cos(rad0);
        const ly1 = CY + rIn * Math.sin(rad0);
        const lx2 = CX + rOut * Math.cos(rad0);
        const ly2 = CY + rOut * Math.sin(rad0);
        const tx = CX + 548 * Math.cos(radMid);
        const ty = CY + 548 * Math.sin(radMid);
        return `
          <line x1="${lx1}" y1="${ly1}" x2="${lx2}" y2="${ly2}" stroke="var(--rule-strong)" stroke-width="1.2" opacity="0.55" />
          <text x="${tx}" y="${ty}" text-anchor="middle" font-size="13" font-weight="700" fill="${sec.color}">${escapeHtml(sec.label)}</text>
        `;
      }).join("");

      // Posicionar las 273 personas individualmente
      const dotsSvg = [];
      SECTORS.forEach((sec) => {
        const secPeople = ALL_PEOPLE.map((p, idx) => ({ p, idx })).filter((item) => sec.filter(item.p));
        for (let g = 0; g <= 7; g++) {
          const genTag = "G" + g;
          const cell = secPeople.filter((item) => item.p.gen === genTag);
          if (!cell.length) continue;
          const pad = 2.4;
          const span = Math.max(4, (sec.a1 - sec.a0) - pad * 2);
          cell.forEach((item, k) => {
            const angle = sec.a0 + pad + ((k + 0.5) / cell.length) * span;
            const rad = toRad(angle);
            const stagger = cell.length > 14 ? ((k % 3) - 1) * 12 : (cell.length > 7 ? ((k % 2) === 0 ? -7 : 7) : 0);
            const r = RINGS[g] + stagger;
            const x = CX + r * Math.cos(rad);
            const y = CY + r * Math.sin(rad);
            const p = item.p;
            const hasBio = Boolean(p.bioId && bioMap[p.bioId]);
            const isSel = item.idx === selectedWheelIdx;
            const fill = STATUS_DOT[p.status] || sec.color;

            let hit = false;
            if (q) {
              hit = `${p.name} ${p.dates} ${p.branch} ${p.note} ${p.records || ""}`.toLowerCase().includes(q);
            }
            const dimmed = q && !hit;
            const radius = isSel || hit ? 9.5 : (hasBio ? 6.8 : 5.2);

            dotsSvg.push(`
              <g class="vtree-node-group ${dimmed ? "dimmed" : ""}" data-wheel-idx="${item.idx}" role="button" tabindex="0">
                ${(isSel || hit) ? `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="var(--accent-terracotta)" stroke-width="2.4" />` : ""}
                ${hasBio ? `<circle cx="${x}" cy="${y}" r="${radius + 2.5}" fill="none" stroke="${sec.color}" stroke-width="1.3" opacity="0.7" />` : ""}
                <circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="var(--bg-surface)" stroke-width="1.6" />
                <title>${escapeHtml(p.name)} (${escapeHtml(p.gen)} · ${escapeHtml(p.dates)})</title>
              </g>
            `);
          });
        }
      });

      const selP = ALL_PEOPLE[selectedWheelIdx] || ALL_PEOPLE[0];

      return `
        <svg id="vtree-active-svg" viewBox="0 0 ${S} ${S}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rueda Genealógica Integral de las 273 Personas">
          <rect x="0" y="0" width="${S}" height="${S}" fill="var(--bg-paper)" />
          <rect x="14" y="14" width="${S - 28}" height="${S - 28}" rx="16" fill="none" stroke="var(--rule-strong)" stroke-width="2" />
          <text x="${CX}" y="48" text-anchor="middle" font-size="20" font-weight="700" fill="var(--ink-primary)">RUEDA GENEALÓGICA INTEGRAL — LAS 273 PERSONAS DEL ARCHIVO</text>
          <text x="${CX}" y="70" text-anchor="middle" font-size="13" fill="var(--ink-secondary)">Cada punto es un familiar ubicado por anillo generacional (G0 centro → G7 exterior) y sector de linaje · Aro exterior = Biografía extensa</text>

          ${ringsSvg}
          ${sectorsSvg}
          ${dotsSvg.join("")}

          <!-- Núcleo Central -->
          <circle cx="${CX}" cy="${CY}" r="76" fill="var(--bg-surface)" stroke="var(--accent-terracotta)" stroke-width="2.5" />
          <text x="${CX}" y="${CY - 12}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink-primary)">LEÓN, GTO.</text>
          <text x="${CX}" y="${CY + 6}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--accent-terracotta)">Hernández Jiménez</text>
          <text x="${CX}" y="${CY + 24}" text-anchor="middle" font-size="12" fill="var(--ink-muted)">273 fichas (G0–G7)</text>

          <!-- Cartela activa inferior -->
          <rect x="190" y="${S - 82}" width="${S - 380}" height="54" rx="10" fill="var(--bg-surface)" stroke="var(--rule-strong)" />
          <text x="${CX}" y="${S - 58}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink-primary)">
            Seleccionado: ${escapeHtml(selP.name)} (${escapeHtml(selP.gen)} · ${escapeHtml(selP.branch)})
          </text>
          <text x="${CX}" y="${S - 39}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)">
            ${escapeHtml(trunc(selP.dates + " — " + selP.note, 96))}
          </text>
        </svg>
      `;
    }

    function renderInspector() {
      if (vMode === "rueda") {
        const p = ALL_PEOPLE[selectedWheelIdx] || ALL_PEOPLE[0];
        inspector.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;">
            <div>
              <div style="display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.25rem;">
                <span class="mono-code">${escapeHtml(p.gen)}</span>
                <span class="badge badge-family">${escapeHtml(p.branch)}</span>
                ${renderBadge(p.status)}
                ${p.bioId ? `<span class="badge badge-bio">📖 Con biografía documentada</span>` : ""}
              </div>
              <strong style="font-family:var(--font-display);font-size:1.3rem;">${escapeHtml(p.name)}</strong>
              <span style="font-size:0.84rem;color:var(--ink-secondary);margin-left:0.45rem;">${escapeHtml(p.dates)}</span>
              <p style="margin:0.25rem 0 0;font-size:0.85rem;color:var(--ink-secondary);">${escapeHtml(p.note)}</p>
            </div>
            <button type="button" class="btn-primary" id="vtree-open-wheel-person">Abrir Ficha y Registros Completos</button>
          </div>
        `;
        const btn = document.getElementById("vtree-open-wheel-person");
        if (btn) btn.addEventListener("click", () => openPersonModal(p));
        return;
      }

      const node = TREE_NODES.find((n) => n.id === selectedId) || TREE_NODES[0];
      const members = node.members || [];
      const single = members.length === 1 ? members[0] : null;

      inspector.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:0.75rem;">
          <div style="flex:1 1 360px;">
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.25rem;">
              <span class="mono-code">G${node.gen}</span>
              ${renderBadge(node.status)}
              <span style="font-size:0.78rem;color:var(--ink-muted);font-weight:600;">${members.length} integrante(s) en este nodo visual</span>
            </div>
            <strong style="font-family:var(--font-display);font-size:1.3rem;">${escapeHtml(node.line1)}</strong>
            <span style="font-size:0.84rem;color:var(--ink-secondary);margin-left:0.4rem;">${escapeHtml(node.line2)} · ${escapeHtml(node.line3)}</span>
            ${members.length > 0 ? `
              <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:0.45rem;">Haz clic en cualquier persona de este nodo para abrir sus registros, entorno histórico y biografía:</div>
              <div class="vtree-chip-list">
                ${members.map((m, i) => `<button type="button" class="vtree-member-chip" data-insp-member="${i}">${escapeHtml(m.name)}${m.bioId ? " 📖" : ""}</button>`).join("")}
              </div>
            ` : ""}
          </div>
          ${single ? `<button type="button" class="btn-primary" id="vtree-open-single">Abrir Expediente y Biografía</button>` : ""}
        </div>
      `;

      if (single) {
        const b = document.getElementById("vtree-open-single");
        if (b) b.addEventListener("click", () => openPersonModal(single));
      }
      inspector.querySelectorAll("[data-insp-member]").forEach((chip) => {
        chip.addEventListener("click", () => {
          const m = members[Number(chip.getAttribute("data-insp-member"))];
          if (m) openPersonModal(m);
        });
      });
    }

    function renderVisualTree() {
      if (flipBtn) {
        flipBtn.style.display = vMode === "rueda" ? "none" : "inline-flex";
      }
      if (vMode === "rueda") {
        stage.innerHTML = buildWheelSvg();
        stage.querySelectorAll("[data-wheel-idx]").forEach((el) => {
          el.addEventListener("click", (ev) => {
            ev.stopPropagation();
            selectedWheelIdx = Number(el.getAttribute("data-wheel-idx"));
            renderVisualTree();
          });
          el.addEventListener("dblclick", (ev) => {
            ev.stopPropagation();
            const p = ALL_PEOPLE[Number(el.getAttribute("data-wheel-idx"))];
            if (p) openPersonModal(p);
          });
        });
      } else {
        stage.innerHTML = buildTreeSvg(vMode === "directo");
        stage.querySelectorAll("[data-vnode-id]").forEach((el) => {
          el.addEventListener("click", (ev) => {
            ev.stopPropagation();
            selectedId = el.getAttribute("data-vnode-id");
            renderVisualTree();
          });
          el.addEventListener("dblclick", (ev) => {
            ev.stopPropagation();
            const nd = TREE_NODES.find((x) => x.id === el.getAttribute("data-vnode-id"));
            if (nd && nd.members && nd.members[0]) openPersonModal(nd.members[0]);
          });
        });
      }
      renderInspector();
    }

    /* Exportación de la imagen interactiva a PNG de alta resolución y SVG autónomo */
    function serializeStandaloneSvg() {
      const svgEl = document.getElementById("vtree-active-svg");
      if (!svgEl) return null;
      const clone = svgEl.cloneNode(true);
      const cs = getComputedStyle(document.documentElement);
      const vars = [
        "--bg-paper", "--bg-paper-Warm", "--bg-surface", "--bg-elevated",
        "--ink-primary", "--ink-secondary", "--ink-muted",
        "--accent-terracotta", "--accent-ochre", "--accent-cypress", "--accent-slate",
        "--status-confirmed-fg", "--status-family-fg", "--rule-hairline", "--rule-strong"
      ];
      const cssText = ":root{" + vars.map((v) => `${v}:${cs.getPropertyValue(v).trim() || "#222"};`).join("") + "} text{font-family:Georgia,serif;}";
      const styleEl = document.createElementNS("http://www.w3.org/2000/svg", "style");
      styleEl.textContent = cssText;
      clone.insertBefore(styleEl, clone.firstChild);
      const vb = clone.getAttribute("viewBox").split(" ").map(Number);
      clone.setAttribute("width", String(vb[2]));
      clone.setAttribute("height", String(vb[3]));
      return { xml: new XMLSerializer().serializeToString(clone), w: vb[2], h: vb[3] };
    }

    const dlSvgBtn = document.getElementById("vtree-download-svg");
    if (dlSvgBtn) {
      dlSvgBtn.addEventListener("click", () => {
        const data = serializeStandaloneSvg();
        if (!data) return;
        const blob = new Blob([data.xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `arbol-familia-hernandez-jimenez-${vMode}.svg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
    }

    const dlPngBtn = document.getElementById("vtree-download-png");
    if (dlPngBtn) {
      dlPngBtn.addEventListener("click", () => {
        const data = serializeStandaloneSvg();
        if (!data) return;
        const img = new Image();
        const svgBlob = new Blob([data.xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(svgBlob);
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = data.w * 2;
          canvas.height = data.h * 2;
          const ctx = canvas.getContext("2d");
          ctx.scale(2, 2);
          ctx.drawImage(img, 0, 0, data.w, data.h);
          URL.revokeObjectURL(url);
          canvas.toBlob((pngBlob) => {
            if (!pngBlob) return;
            const pngUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement("a");
            a.href = pngUrl;
            a.download = `arbol-familia-hernandez-jimenez-${vMode}.png`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
          }, "image/png");
        };
        img.src = url;
      });
    }

    /* Eventos de modos, orientación, búsqueda y pan/zoom */
    document.querySelectorAll("[data-vtree-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        vMode = btn.getAttribute("data-vtree-mode");
        document.querySelectorAll("[data-vtree-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        if (vMode === "directo") {
          const cur = TREE_NODES.find((x) => x.id === selectedId);
          if (!cur || !cur.directOnly) selectedId = "vn-g4-juanhg";
        }
        resetZoom();
        renderVisualTree();
      });
    });

    if (flipBtn) {
      flipBtn.addEventListener("click", () => {
        rootsAtBottom = !rootsAtBottom;
        renderVisualTree();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchTerm = e.target.value || "";
        if (searchTerm.trim().length >= 2) {
          const q = searchTerm.trim().toLowerCase();
          if (vMode === "rueda") {
            const idx = ALL_PEOPLE.findIndex((p) => `${p.name} ${p.dates} ${p.note}`.toLowerCase().includes(q));
            if (idx >= 0) selectedWheelIdx = idx;
          } else {
            const pool = TREE_NODES.filter((n) => vMode !== "directo" || n.directOnly);
            const hit = pool.find((n) => `${n.line1} ${n.line2} ${n.line3} ${n.members.map((m) => m.name).join(" ")}`.toLowerCase().includes(q));
            if (hit) selectedId = hit.id;
          }
        }
        renderVisualTree();
      });
    }

    document.getElementById("vtree-zoom-in")?.addEventListener("click", () => {
      scale = Math.min(3.2, +(scale + 0.25).toFixed(2));
      applyTransform();
    });
    document.getElementById("vtree-zoom-out")?.addEventListener("click", () => {
      scale = Math.max(0.55, +(scale - 0.25).toFixed(2));
      applyTransform();
    });
    document.getElementById("vtree-zoom-reset")?.addEventListener("click", resetZoom);

    viewport.addEventListener("pointerdown", (e) => {
      if (e.target.closest("[data-vnode-id]") || e.target.closest("[data-wheel-idx]")) return;
      isDragging = true;
      dragStartX = e.clientX - panX;
      dragStartY = e.clientY - panY;
      viewport.classList.add("dragging");
      viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      panX = e.clientX - dragStartX;
      panY = e.clientY - dragStartY;
      applyTransform();
    });
    const endDrag = () => {
      isDragging = false;
      viewport.classList.remove("dragging");
    };
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);

    viewport.addEventListener("wheel", (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      scale = Math.min(3.2, Math.max(0.55, +(scale + delta).toFixed(2)));
      applyTransform();
    }, { passive: false });

    renderVisualTree();
  }

  /* Inicialización General */
  document.addEventListener("DOMContentLoaded", () => {
    initVisualTreeStudio();
    renderDirectTree();
    renderBiographiesSection();
    renderDiscoveries();
    renderMap();
    renderBranchTabs();
    renderCensusSummaryTable();
    renderTimeline();
    renderDirectory();
    renderHomonymsAndRoadmap();

    const perspSelect = document.getElementById("perspective-select");
    if (perspSelect) {
      perspSelect.addEventListener("change", (e) => {
        currentPerspective = e.target.value;
        renderDirectTree();
        renderBiographiesSection();
      });
    }

    ["search-query", "filter-branch", "filter-status"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", renderDirectory);
        el.addEventListener("change", renderDirectory);
      }
    });

    const suppToggle = document.getElementById("toggle-supplementary");
    if (suppToggle) {
      suppToggle.addEventListener("change", (e) => {
        includeSupplementary = e.target.checked;
        renderDirectory();
      });
    }

    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const html = document.documentElement;
        const next = html.getAttribute("data-theme") === "nocturno" ? "claro" : "nocturno";
        html.setAttribute("data-theme", next);
        themeBtn.textContent = next === "nocturno" ? "☀ Modo Papel" : "☾ Modo Nocturno";
      });
    }

    const printBtn = document.getElementById("print-btn");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }

    const closeBtn = document.getElementById("person-modal-close");
    const backdrop = document.getElementById("person-modal");
    if (closeBtn) closeBtn.addEventListener("click", closePersonModal);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closePersonModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePersonModal();
    });
  });
})();
