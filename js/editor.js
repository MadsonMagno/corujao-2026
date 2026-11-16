import {
  state,
  escapeHtml,
  saveResults,
  resetResults,
  computeMatch,
  toast,
} from "./store.js";
import { renderPost } from "./render.js";
import { generateDraft } from "./draft.js";

const formState = {
  editing: null,
  winner: null,
  teams: null,
};

let confirmCallback = null;

function el(id) {
  return document.getElementById(id);
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isEditorOpen() {
  const modal = el("editor");
  return Boolean(modal && !modal.classList.contains("hidden"));
}

function updateStatus() {
  const status = el("editor-status");
  if (!status) return;
  const count = state.results.partidas.length;
  status.textContent = count ? `${count} partida(s) lançada(s) · salvo neste navegador` : "Nenhuma partida lançada";
}

function teamStats(match) {
  const map = new Map();
  if (!match) return map;
  match.jogadores.forEach((item) => map.set(item.nome, item));
  return map;
}

function splitTeams(match) {
  const sideA = [];
  const sideB = [];
  match.jogadores.forEach((item) => {
    if (item.time === "a") sideA.push(item.nome);
    else if (item.time === "b") sideB.push(item.nome);
    else if (item.win) sideA.push(item.nome);
    else sideB.push(item.nome);
  });
  if (sideA.length === 0 || sideB.length === 0) {
    sideA.length = 0;
    sideB.length = 0;
    match.jogadores.forEach((item, index) => {
      if (index < match.jogadores.length / 2) sideA.push(item.nome);
      else sideB.push(item.nome);
    });
  }
  return {
    teamA: { side: "a", nome: "Time Azul", jogadores: sideA.map((name) => state.players.find((player) => player.nome === name)).filter(Boolean) },
    teamB: { side: "b", nome: "Time Vermelho", jogadores: sideB.map((name) => state.players.find((player) => player.nome === name)).filter(Boolean) },
  };
}

function rowMarkup(player, statMap) {
  const stat = statMap.get(player.nome) || {};
  const value = (field) => (stat[field] !== undefined && stat[field] !== null ? escapeHtml(stat[field]) : "");
  return `<div class="match-row" data-player="${escapeHtml(player.nome)}">
    <span class="row-name">${escapeHtml(player.nome)}</span>
    <input data-field="kills" type="number" min="0" placeholder="K" value="${value("kills")}">
    <input data-field="deaths" type="number" min="0" placeholder="D" value="${value("deaths")}">
    <input data-field="assists" type="number" min="0" placeholder="A" value="${value("assists")}">
    <input data-field="dano" type="number" min="0" placeholder="Dano" value="${value("dano")}">
    <input data-field="farm" type="number" min="0" placeholder="Farm" value="${value("farm")}">
    <input data-field="visao" type="number" min="0" placeholder="Visão" value="${value("visao")}">
  </div>`;
}

function teamMarkup(team, statMap) {
  const rows = team.jogadores.map((player) => rowMarkup(player, statMap)).join("");
  return `<h4><span>${team.nome}</span><button type="button" class="btn win-btn" data-win="${team.side}">VENCEDOR</button></h4>
    <div class="match-row head"><span class="row-name">JOGADOR</span><span>K</span><span>D</span><span>A</span><span>DANO</span><span>FARM</span><span>VISÃO</span></div>
    ${rows}`;
}

function setWinner(side) {
  formState.winner = side;
  document.querySelectorAll("#match-form .win-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.win === side);
  });
  document.querySelectorAll("#match-form .match-team").forEach((container) => {
    const teamSide = container.id === "form-team-a" ? "a" : "b";
    container.classList.toggle("winner", teamSide === side);
  });
}

function populateSelects(match) {
  const mvp = el("match-mvp");
  const bagre = el("match-bagre");
  if (!mvp || !bagre) return;
  const options = state.players
    .map((player) => `<option value="${escapeHtml(player.nome)}">${escapeHtml(player.nome)}</option>`)
    .join("");
  mvp.innerHTML = `<option value="">Automático pela nota</option>${options}`;
  bagre.innerHTML = `<option value="">Automático pela nota</option>${options}`;
  mvp.value = match && match.mvp ? match.mvp : "";
  bagre.value = match && match.bagre ? match.bagre : "";
}

function fillTeams(teams, match) {
  const statMap = teamStats(match);
  const teamA = el("form-team-a");
  const teamB = el("form-team-b");
  if (teamA) {
    teamA.className = "match-team blue";
    teamA.innerHTML = teamMarkup(teams.teamA, statMap);
  }
  if (teamB) {
    teamB.className = "match-team red";
    teamB.innerHTML = teamMarkup(teams.teamB, statMap);
  }
  formState.teams = teams;
  formState.winner = match && match.vencedor ? match.vencedor : null;
  if (formState.winner) setWinner(formState.winner);
}

function showForm() {
  const form = el("match-form");
  if (form) {
    form.classList.remove("hidden");
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function startNewMatch(index = null) {
  const dateInput = el("match-date");
  const nameInput = el("match-name");
  const match = index !== null ? state.results.partidas[index] : null;
  formState.editing = index;
  if (dateInput) dateInput.value = match && match.data ? match.data.slice(0, 10) : today();
  if (nameInput) nameInput.value = match ? match.nome || "" : `Partida ${state.results.partidas.length + 1}`;
  const teams = match ? splitTeams(match) : state.teams || generateDraft(state.players);
  fillTeams(teams, match);
  populateSelects(match);
  showForm();
  updateStatus();
}

function collectStats() {
  const stats = [];
  const containers = [
    { node: el("form-team-a"), side: "a" },
    { node: el("form-team-b"), side: "b" },
  ];
  for (const { node, side } of containers) {
    if (!node) continue;
    node.querySelectorAll(".match-row[data-player]").forEach((row) => {
      const read = (field) => {
        const input = row.querySelector(`[data-field="${field}"]`);
        return input ? Math.max(0, Number(input.value) || 0) : 0;
      };
      stats.push({
        nome: row.dataset.player,
        time: side,
        kills: read("kills"),
        deaths: read("deaths"),
        assists: read("assists"),
        dano: read("dano"),
        farm: read("farm"),
        visao: read("visao"),
        win: formState.winner === side,
      });
    });
  }
  return stats;
}

function saveMatch(event) {
  event.preventDefault();
  const dateInput = el("match-date");
  const nameInput = el("match-name");
  if (!dateInput || !dateInput.value) {
    toast("Informe a data da partida");
    return;
  }
  if (!formState.winner) {
    toast("Marque o time vencedor");
    return;
  }
  const stats = collectStats();
  if (!stats.length) {
    toast("Nenhum jogador no formulário");
    return;
  }
  const mvp = el("match-mvp");
  const bagre = el("match-bagre");
  const match = {
    id: formState.editing !== null ? state.results.partidas[formState.editing].id : `partida-${Date.now()}`,
    data: dateInput.value,
    nome: nameInput && nameInput.value ? nameInput.value : `Partida ${state.results.partidas.length + 1}`,
    vencedor: formState.winner,
    mvp: mvp ? mvp.value : "",
    bagre: bagre ? bagre.value : "",
    jogadores: stats,
  };
  if (formState.editing !== null) {
    state.results.partidas[formState.editing] = match;
  } else {
    state.results.partidas.push(match);
  }
  state.results.partidas = state.results.partidas.map((item) => computeMatch(item));
  saveResults();
  renderPost();
  renderEditorList();
  updateStatus();
  hideForm();
  toast("Partida salva");
}

function hideForm() {
  const form = el("match-form");
  if (form) form.classList.add("hidden");
  formState.editing = null;
  formState.winner = null;
  formState.teams = null;
}

function renderEditorList() {
  const list = el("editor-list");
  if (!list) return;
  const matches = state.results.partidas;
  if (!matches.length) {
    list.innerHTML = '<div class="editor-empty">Nenhuma partida lançada. Clique em NOVA PARTIDA para começar.</div>';
    updateStatus();
    return;
  }
  list.innerHTML = matches
    .map((match, index) => {
      const date = match.data ? match.data.split("-").reverse().join("/") : "sem data";
      const winner = match.vencedor === "b" ? "Time Vermelho" : "Time Azul";
      return `<div class="editor-item">
        <div><strong>${escapeHtml(match.nome || `Partida ${index + 1}`)} · ${escapeHtml(date)}</strong>
        <span>${winner} venceu · MVP ${escapeHtml(match.mvp)} · Bagre ${escapeHtml(match.bagre)}</span></div>
        <div class="actions">
          <button type="button" class="btn" data-edit="${index}">EDITAR</button>
          <button type="button" class="btn danger" data-del="${index}">EXCLUIR</button>
        </div>
      </div>`;
    })
    .join("");
  updateStatus();
}

export function openEditor() {
  const modal = el("editor");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderEditorList();
  if (!state.results.partidas.length) startNewMatch();
}

export function closeEditor() {
  const modal = el("editor");
  if (modal) modal.classList.add("hidden");
  hideForm();
}

function confirmAction(text, callback) {
  const modal = el("confirm");
  const textNode = el("confirm-text");
  if (!modal) {
    callback();
    return;
  }
  if (textNode) textNode.textContent = text;
  confirmCallback = callback;
  modal.classList.remove("hidden");
}

function closeConfirm() {
  const modal = el("confirm");
  if (modal) modal.classList.add("hidden");
  confirmCallback = null;
}

function exportResults() {
  const payload = JSON.stringify({ partidas: state.results.partidas }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "corujao-2026-resultados.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast("JSON exportado");
}

function importResults(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || !Array.isArray(parsed.partidas)) throw new Error("formato");
      state.results.partidas = parsed.partidas.map((match) => computeMatch(match));
      saveResults();
      renderPost();
      renderEditorList();
      toast("Resultados importados");
    } catch (error) {
      toast("Arquivo JSON inválido");
    }
  });
  reader.readAsText(file);
}

function handleListClick(event) {
  const edit = event.target.closest("[data-edit]");
  if (edit) {
    startNewMatch(Number(edit.dataset.edit));
    return;
  }
  const remove = event.target.closest("[data-del]");
  if (remove) {
    const index = Number(remove.dataset.del);
    confirmAction("Excluir esta partida dos resultados?", () => {
      state.results.partidas.splice(index, 1);
      saveResults();
      renderPost();
      renderEditorList();
      hideForm();
      toast("Partida excluída");
    });
  }
}

export function initEditor() {
  const modal = el("editor");
  if (!modal) return;
  const form = el("match-form");
  const closeButton = el("btn-close-editor");
  const newButton = el("btn-new-match");
  const cancelButton = el("btn-cancel-match");
  const exportButton = el("btn-export");
  const clearButton = el("btn-clear");
  const importInput = el("import-file");
  const draftButton = el("btn-fill-draft");
  const list = el("editor-list");
  const confirmYes = el("confirm-yes");
  const confirmNo = el("confirm-no");
  const confirmModal = el("confirm");

  if (form) form.addEventListener("submit", saveMatch);
  if (closeButton) closeButton.addEventListener("click", closeEditor);
  if (newButton) newButton.addEventListener("click", () => startNewMatch());
  if (cancelButton) cancelButton.addEventListener("click", hideForm);
  if (exportButton) exportButton.addEventListener("click", exportResults);
  if (clearButton) {
    clearButton.addEventListener("click", () => {
      confirmAction("Apagar todos os resultados lançados?", () => {
        resetResults();
        renderPost();
        renderEditorList();
        hideForm();
        toast("Resultados apagados");
      });
    });
  }
  if (importInput) {
    importInput.addEventListener("change", () => {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      confirmAction("Importar este arquivo e substituir os resultados atuais?", () => importResults(file));
      importInput.value = "";
    });
  }
  if (draftButton) {
    draftButton.addEventListener("click", () => {
      const teams = state.teams || generateDraft(state.players);
      fillTeams(teams, null);
      toast("Times do draft carregados");
    });
  }
  if (list) list.addEventListener("click", handleListClick);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeEditor();
  });
  if (form) {
    form.addEventListener("click", (event) => {
      const winnerButton = event.target.closest("[data-win]");
      if (winnerButton) setWinner(winnerButton.dataset.win);
    });
  }
  if (confirmYes) {
    confirmYes.addEventListener("click", () => {
      const callback = confirmCallback;
      closeConfirm();
      if (callback) callback();
    });
  }
  if (confirmNo) confirmNo.addEventListener("click", closeConfirm);
  if (confirmModal) {
    confirmModal.addEventListener("click", (event) => {
      if (event.target === confirmModal) closeConfirm();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (confirmModal && !confirmModal.classList.contains("hidden")) {
      closeConfirm();
      return;
    }
    if (isEditorOpen()) closeEditor();
  });
}
