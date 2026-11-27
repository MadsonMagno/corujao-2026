export const state = {
  players: [],
  previous: [],
  edition: null,
  history: null,
  pos: null,
  midia: null,
  results: { partidas: [] },
  teams: null,
  scene: "capa",
  cameraSafe: false,
  clean: false,
};

const STORAGE_KEY = "corujao-2026-resultados";

export const ROLES = ["TOP", "JUNGLE", "MID", "ADC", "SUPPORT"];

export const ROLE_LABEL = {
  TOP: "TOP",
  JUNGLE: "JUNGLE",
  MID: "MID",
  ADC: "ADC",
  SUPPORT: "SUPORTE",
};

export const ROLE_ICON = {
  TOP: "assets/rotas/top.png",
  JUNGLE: "assets/rotas/jungle.png",
  MID: "assets/rotas/mid.png",
  ADC: "assets/rotas/adc.png",
  SUPPORT: "assets/rotas/suporte.png",
};

export const TIER_ORDER = [
  "CHALLENGER",
  "GRANDMASTER",
  "MASTER",
  "DIAMOND",
  "EMERALD",
  "PLATINUM",
  "GOLD",
  "SILVER",
  "BRONZE",
  "IRON",
  "UNRANKED",
];

export const TIER_LABEL = {
  CHALLENGER: "Challenger",
  GRANDMASTER: "Grão-Mestre",
  MASTER: "Mestre",
  DIAMOND: "Diamante",
  EMERALD: "Esmeralda",
  PLATINUM: "Platina",
  GOLD: "Ouro",
  SILVER: "Prata",
  BRONZE: "Bronze",
  IRON: "Ferro",
  UNRANKED: "Sem elo",
};

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function formatNumber(value) {
  const number = Number(value) || 0;
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(number);
}

export function formatDecimal(value, digits = 1) {
  const number = Number(value) || 0;
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(number);
}

export function formatCompact(value) {
  const number = Number(value) || 0;
  if (number >= 1000000) return `${formatDecimal(number / 1000000, 1)}M`;
  if (number >= 1000) return `${formatDecimal(number / 1000, 0)}k`;
  return formatNumber(number);
}

export function formatPct(value) {
  return `${formatDecimal(value, 1)}%`;
}

export function tierSlug(tier) {
  return String(tier || "UNRANKED").toLowerCase();
}

export function playerByName(name) {
  const target = String(name || "").toLowerCase();
  return state.players.find((player) => player.nome.toLowerCase() === target) || null;
}

export function playerById(id) {
  return state.players.find((player) => player.id === id) || null;
}

export function photoOf(player) {
  return player && player.foto ? player.foto : "assets/branding/avatar.svg";
}

export function emblemOf(player) {
  return `assets/elos/${tierSlug(player && player.tier)}.webp`;
}

export function mainOf(player) {
  return player && player.mains && player.mains.length ? player.mains[0] : null;
}

export function totalGames(player) {
  return (Number(player.wins) || 0) + (Number(player.losses) || 0);
}

export function scoreOf(player) {
  return Number(player.mmr) || 0;
}

export function computeScore(stat, rules) {
  const weights = rules.score;
  const raw =
    (Number(stat.kills) || 0) * weights.kill +
    (Number(stat.assists) || 0) * weights.assist +
    (Number(stat.deaths) || 0) * weights.death +
    ((Number(stat.dano) || 0) / 1000) * weights.danoMil +
    ((Number(stat.farm) || 0) / 10) * weights.farmDez +
    (Number(stat.visao) || 0) * weights.visao +
    (stat.win ? weights.vitoria : 0);
  return Math.round(raw * 10) / 10;
}

export function computeMatch(match) {
  const rules = state.edition.regras;
  const jogadores = match.jogadores.map((item) => {
    const win = Boolean(item.win);
    const score = computeScore({ ...item, win }, rules);
    return { ...item, win, score };
  });
  const ordered = [...jogadores].sort((a, b) => b.score - a.score);
  const mvp = match.mvp || (ordered[0] ? ordered[0].nome : "");
  const bagre = match.bagre || (ordered[ordered.length - 1] ? ordered[ordered.length - 1].nome : "");
  return { ...match, jogadores, mvp, bagre };
}

export function buildRanking(matches) {
  const map = new Map();
  const ensure = (name) => {
    if (!map.has(name)) {
      map.set(name, {
        nome: name,
        pontos: 0,
        jogos: 0,
        vitorias: 0,
        derrotas: 0,
        kills: 0,
        deaths: 0,
        assists: 0,
        dano: 0,
        farm: 0,
        visao: 0,
        mvps: 0,
        bagres: 0,
        scoreTotal: 0,
        melhorScore: 0,
      });
    }
    return map.get(name);
  };
  state.players.forEach((player) => ensure(player.nome));
  matches.forEach((match) => {
    match.jogadores.forEach((stat) => {
      const item = ensure(stat.nome);
      item.jogos += 1;
      if (stat.win) {
        item.vitorias += 1;
        item.pontos += state.edition.regras.vitoria;
      } else {
        item.derrotas += 1;
      }
      item.kills += Number(stat.kills) || 0;
      item.deaths += Number(stat.deaths) || 0;
      item.assists += Number(stat.assists) || 0;
      item.dano += Number(stat.dano) || 0;
      item.farm += Number(stat.farm) || 0;
      item.visao += Number(stat.visao) || 0;
      item.scoreTotal += Number(stat.score) || 0;
      item.melhorScore = Math.max(item.melhorScore, Number(stat.score) || 0);
      if (match.mvp === stat.nome) {
        item.mvps += 1;
        item.pontos += state.edition.regras.mvp;
      }
      if (match.bagre === stat.nome) {
        item.bagres += 1;
        item.pontos += state.edition.regras.bagre;
      }
    });
  });
  return [...map.values()]
    .map((item) => ({
      ...item,
      kda: Math.round(((item.kills + item.assists) / Math.max(1, item.deaths)) * 100) / 100,
      winrate: Math.round((item.vitorias / Math.max(1, item.jogos)) * 1000) / 10,
      scoreMedio: Math.round((item.scoreTotal / Math.max(1, item.jogos)) * 10) / 10,
    }))
    .sort((a, b) => b.pontos - a.pontos || b.vitorias - a.vitorias || b.kda - a.kda);
}

export function totalMatches() {
  return state.results.partidas.length;
}

export function uniquePlayers() {
  const names = new Set();
  state.results.partidas.forEach((match) => match.jogadores.forEach((stat) => names.add(stat.nome)));
  return names.size;
}

export function saveResults() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.results));
}

export function resetResults() {
  state.results = { partidas: [] };
  localStorage.removeItem(STORAGE_KEY);
}

export function loadResults() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored);
    if (parsed && Array.isArray(parsed.partidas)) return parsed;
  } catch (error) {
    return null;
  }
  return null;
}

export async function fetchJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`Falha ao carregar ${path}`);
  return response.json();
}

export async function loadData() {
  const [players, previous, edition, history, pos, midia, results] = await Promise.all([
    fetchJson("data/players.json"),
    fetchJson("data/history/players-2025.json").catch(() => []),
    fetchJson("data/edition.json"),
    fetchJson("data/history-2025.json"),
    fetchJson("data/pos-2026.json").catch(() => null),
    fetchJson("data/midia-2026.json").catch(() => null),
    fetchJson("data/results.json").catch(() => ({ partidas: [] })),
  ]);
  state.players = players;
  state.previous = previous;
  state.edition = edition;
  state.history = history;
  state.pos = pos;
  state.midia = midia;
  state.results = loadResults() || (results && Array.isArray(results.partidas) ? results : { partidas: [] });
  state.results.partidas = state.results.partidas.map((match) => computeMatch(match));
}

let toastTimer = null;

export function toast(message) {
  const element = document.getElementById("toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove("show"), 2200);
}
