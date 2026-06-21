// AI映像制作ツールマップ — UIロジック
(function () {
  "use strict";

  const SVC_BY_ID = Object.fromEntries(SERVICES.map(s => [s.id, s]));
  const state = { cat: "all", q: "" };

  const $ = sel => document.querySelector(sel);
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- 工程マップ ---------- */
  function renderProcess() {
    const flow = $("#process-flow");
    CATEGORIES.forEach(c => {
      const node = el("button", "process-node");
      node.innerHTML = `<div class="pe">${c.emoji}</div><div class="pn">${esc(c.name)}</div><div class="pd">${esc(c.desc)}</div>`;
      node.addEventListener("click", () => {
        setCat(c.id);
        $("#services").scrollIntoView({ behavior: "smooth" });
      });
      flow.appendChild(node);
    });
  }

  /* ---------- ワークフロー ---------- */
  function renderWorkflows() {
    const list = $("#workflow-list");
    WORKFLOWS.forEach(wf => {
      const card = el("div", "workflow-card");
      const steps = wf.steps.map((st, i) => {
        const chips = st.svc.map(id => {
          const s = SVC_BY_ID[id];
          return s ? `<span class="chip" data-svc="${id}">${esc(s.name)}</span>` : "";
        }).join("");
        return `<div class="wf-step">
          <div class="wf-num">${i + 1}</div>
          <div class="wf-meta">
            <div class="wf-cat">${esc(CAT[st.cat] || st.cat)}：${esc(st.title)}</div>
            <div class="wf-svc">${chips}</div>
          </div>
        </div>`;
      }).join("");
      card.innerHTML = `<h3>${wf.emoji} ${esc(wf.name)}</h3>
        <p class="wf-desc">${esc(wf.desc)}</p>
        <div class="wf-steps">${steps}</div>`;
      list.appendChild(card);
    });
    list.addEventListener("click", e => {
      const chip = e.target.closest(".chip[data-svc]");
      if (chip) openModal(chip.dataset.svc);
    });
  }

  /* ---------- フィルタ ---------- */
  function renderFilters() {
    const box = $("#filters");
    const mk = (id, label) => {
      const b = el("button", "filter-btn" + (state.cat === id ? " active" : ""), esc(label));
      b.dataset.cat = id;
      b.addEventListener("click", () => setCat(id));
      return b;
    };
    box.innerHTML = "";
    box.appendChild(mk("all", "すべて"));
    CATEGORIES.forEach(c => box.appendChild(mk(c.id, `${c.emoji} ${c.name}`)));
  }

  function setCat(id) {
    state.cat = id;
    renderFilters();
    renderServices();
  }

  /* ---------- サービス一覧 ---------- */
  function matches(s) {
    if (state.cat !== "all" && !s.cats.includes(state.cat)) return false;
    if (state.q) {
      const hay = [s.name, s.short, s.desc, ...s.strengths, ...s.bestFor, ...s.cats.map(c => CAT[c])].join(" ").toLowerCase();
      if (!hay.includes(state.q)) return false;
    }
    return true;
  }

  function renderServices() {
    const grid = $("#service-grid");
    const list = SERVICES.filter(matches);
    grid.innerHTML = "";
    $("#count").textContent = `${list.length} 件のサービス`;
    if (!list.length) {
      grid.appendChild(el("p", "empty", "条件に合うサービスがありません。"));
      return;
    }
    list.forEach(s => {
      const card = el("div", "service-card");
      const catTags = s.cats.slice(0, 3).map(c => `<span class="tag">${esc(CAT[c])}</span>`).join("");
      card.innerHTML = `<h3>${esc(s.name)}</h3>
        <p class="sc-short">${esc(s.short)}</p>
        <div class="tags">${catTags}<span class="tag lvl-${s.level}">${esc(LEVEL_LABEL[s.level])}</span></div>`;
      card.addEventListener("click", () => openModal(s.id));
      grid.appendChild(card);
    });
  }

  /* ---------- 比較表 ---------- */
  function renderCompare() {
    const tbody = $("#compare-table tbody");
    SERVICES.forEach(s => {
      const tr = el("tr");
      tr.innerHTML = `<td class="lk">${esc(s.name)}</td>
        <td>${esc(CAT[s.cats[0]])}</td>
        <td>${esc(s.strengths.slice(0, 3).join("・"))}</td>
        <td>${esc(PRICING_LABEL[s.pricing] || "—")}</td>
        <td>${esc(LEVEL_LABEL[s.level])}</td>`;
      tr.addEventListener("click", () => openModal(s.id));
      tbody.appendChild(tr);
    });
  }

  /* ---------- モーダル ---------- */
  function relatedServices(s) {
    // 同じカテゴリを共有する他サービス（最大6件）
    return SERVICES.filter(o => o.id !== s.id && o.cats.some(c => s.cats.includes(c))).slice(0, 6);
  }
  function workflowsWith(id) {
    return WORKFLOWS.filter(wf => wf.steps.some(st => st.svc.includes(id)));
  }

  function openModal(id) {
    const s = SVC_BY_ID[id];
    if (!s) return;
    const body = $("#modal-body");
    const cats = s.cats.map(c => `<span class="tag">${esc(CAT[c])}</span>`).join("");
    const ul = arr => `<ul>${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const urls = s.urls && s.urls.length
      ? `<div class="m-block"><h4>公式 / 参考URL</h4><div class="m-urls">${s.urls.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join("")}</div></div>`
      : "";
    const related = relatedServices(s);
    const relHtml = related.length
      ? `<div class="m-block"><h4>関連サービス</h4><div class="m-related">${related.map(r => `<span class="chip" data-svc="${r.id}">${esc(r.name)}</span>`).join("")}</div></div>`
      : "";
    const wfs = workflowsWith(id);
    const wfHtml = wfs.length
      ? `<div class="m-block"><h4>このサービスを含むワークフロー</h4><div class="m-related">${wfs.map(w => `<span class="tag">${w.emoji} ${esc(w.name)}</span>`).join("")}</div></div>`
      : "";

    body.innerHTML = `
      <h2>${esc(s.name)}</h2>
      <div class="m-cats">${cats}</div>
      <div class="m-meta">
        <span class="tag lvl-${s.level}">${esc(LEVEL_LABEL[s.level])}</span>
        <span class="tag">${esc(PRICING_LABEL[s.pricing] || "料金要確認")}</span>
      </div>
      <p class="m-desc">${esc(s.desc)}</p>
      <div class="m-block"><h4>得意なこと</h4>${ul(s.strengths)}</div>
      <div class="m-block bad"><h4>苦手なこと</h4>${ul(s.weaknesses)}</div>
      <div class="m-block"><h4>使いどころ</h4>${ul(s.bestFor)}</div>
      ${urls}${relHtml}${wfHtml}`;

    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    $("#modal").hidden = true;
    document.body.style.overflow = "";
  }

  /* ---------- イベント ---------- */
  function bind() {
    $("#search").addEventListener("input", e => {
      state.q = e.target.value.trim().toLowerCase();
      renderServices();
    });
    document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeModal));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
    $("#modal-body").addEventListener("click", e => {
      const chip = e.target.closest(".chip[data-svc]");
      if (chip) openModal(chip.dataset.svc);
    });
  }

  /* ---------- init ---------- */
  renderProcess();
  renderWorkflows();
  renderFilters();
  renderServices();
  renderCompare();
  bind();
})();
