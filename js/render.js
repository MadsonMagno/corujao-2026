import {
  state,
  escapeHtml,
  formatNumber,
  formatDecimal,
  formatPct,
  formatCompact,
  ROLE_LABEL,
  ROLE_ICON,
  TIER_LABEL,
  TIER_ORDER,
  tierSlug,
  photoOf,
  emblemOf,
  mainOf,
  playerByName,
  playerById,
  buildRanking,
  uniquePlayers,
} from "./store.js";
import { generateDraft, winProbability, buildDuels } from "./draft.js";

const AVATAR = "assets/branding/avatar.svg";

function setHtml(id, html) {
  const node = document.getElementById(id);
  if (node) node.innerHTML = html;
}

function setText(id, text) {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

function imgTag(player, className) {
  const source = player && player.foto ? player.foto : AVATAR;
  const alt = escapeHtml(player ? player.nome : "Jogador");
  return `<img class="${className}" src="${escapeHtml(source)}" alt="${alt}" loading="lazy" onerror="this.src='${AVATAR}'">`;
}


function previousByName(name) {
  const target = String(name || "").toLowerCase();
  return (state.previous || []).find((player) => player.nome.toLowerCase() === target) || null;
}

function previousAccountFor(player) {
  const nick = String(player.nick || "").toLowerCase();
  const oldNick = String(player.nickAnterior || "").toLowerCase();
  return (
    (state.previous || []).find((old) => {
      const other = String(old.nick || "").toLowerCase();
      return Boolean(other) && (other === nick || other === oldNick);
    }) || null
  );
}

function historyPlayerName(name) {
  const old = (state.previous || []).find((p) => p.nome.toLowerCase() === String(name || "").toLowerCase());
  if (old) {
    const reused = state.players.some(
      (player) => player.nome.toLowerCase() === old.nome.toLowerCase() && previousAccountFor(player) !== old,
    );
    if (reused && old.nick) {
      return `${old.nome} (${old.nick.split("#")[0]})`;
    }
  }
  return name;
}

function absentMark(name) {
  const old = (state.previous || []).find((p) => p.nome.toLowerCase() === String(name || "").toLowerCase());
  if (old) {
    const isReturning = state.players.some((player) => previousAccountFor(player) === old);
    return isReturning ? "" : '<em class="absent-mark">FORA DE 2026</em>';
  }
  const current = playerByName(name);
  return current ? "" : '<em class="absent-mark">FORA DE 2026</em>';
}

function memberPhoto(name, className) {
  const player = previousByName(name);
  if (!player) return `<img class="${className}" src="${AVATAR}" alt="">`;
  return `<img class="${className}" src="assets/fotos/2025/${player.id}.webp" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='${AVATAR}'">`;
}

function eloLabel(player) {
  const tier = player.tier || "UNRANKED";
  if (tier === "UNRANKED") return "Sem elo";
  const rank = player.rank && player.rank !== "nan" ? ` ${player.rank}` : "";
  const pdl = Number(player.pdl) > 0 ? ` · ${formatNumber(player.pdl)} PDL` : "";
  return `${TIER_LABEL[tier] || tier}${rank}${pdl}`;
}

function nickLabel(player) {
  return player && player.nick ? player.nick : "Sem Riot ID";
}

function winrateLabel(player) {
  const games = (Number(player.wins) || 0) + (Number(player.losses) || 0);
  return games > 0 ? formatPct(player.winrate) : "—";
}

function roleChip(player) {
  return `<span class="role-chip"><img src="${ROLE_ICON[player.rota] || ROLE_ICON.MID}" alt="">${ROLE_LABEL[player.rota] || player.rota}</span>`;
}

function captainChip(player) {
  if (!player.capitao) return "";
  return `<span class="captain-mark"><svg><use href="#crown-mark"/></svg>CAPITÃO</span>`;
}

function champIcon(main, className = "champ-icon") {
  if (!main || !main.id) return "";
  return `<img class="${className}" src="assets/campeoes/${escapeHtml(main.id)}.png" alt="${escapeHtml(main.nome)}" title="${escapeHtml(main.nome)}" loading="lazy" onerror="this.style.display='none'">`;
}

function champIcons(player, limit = 3) {
  const mains = (player.mains || []).slice(0, limit);
  if (!mains.length) return "";
  return `<span class="champ-icons">${mains.map((main) => champIcon(main)).join("")}</span>`;
}

function rosterCard(player) {
  const mains = (player.mains || []).slice(0, 3);
  const mainsMarkup = mains
    .map((main) => `<span class="main-chip">${champIcon(main)}${escapeHtml(main.nome)}</span>`)
    .join("");
  return `<article class="player-card" data-tier="${escapeHtml(player.tier || "UNRANKED")}">
  <div class="player-visual">
    ${imgTag(player, "player-photo")}
    <div class="player-top">${roleChip(player)}${captainChip(player)}</div>
    <img class="elo-emblem" src="${emblemOf(player)}" alt="">
    <span class="elo-frame"></span>
  </div>
  <div class="player-info">
    <span class="player-nick">${escapeHtml(nickLabel(player))}</span>
    <span class="player-name">${escapeHtml(player.nome)}</span>
    <span class="player-elo">${escapeHtml(eloLabel(player))}</span>
    <div class="player-stats">
      <div><span>MMR</span><strong>${formatNumber(player.mmr)}</strong></div>
      <div><span>WINRATE</span><strong>${winrateLabel(player)}</strong></div>
      <div><span>NÍVEL</span><strong>${formatNumber(player.nivel)}</strong></div>
    </div>
    <div class="player-mains">${mainsMarkup}</div>
  </div>
</article>`;
}

function coverFace(player, variant = "") {
  const main = mainOf(player);
  return `<button class="cover-face ${variant}" type="button" data-flip aria-expanded="false" data-tier="${escapeHtml(player.tier || "UNRANKED")}" aria-label="Ver dados de ${escapeHtml(player.nome)}">
    <span class="face-inner">
      <span class="face-front">
        ${imgTag(player, "cover-photo")}
        <span class="face-name">${escapeHtml(player.nome)}</span>
      </span>
      <span class="face-back">
        <img class="face-emblem" src="${emblemOf(player)}" alt="">
        <span class="face-nick">${escapeHtml(nickLabel(player))}</span>
        <strong class="face-title">${escapeHtml(player.nome)}</strong>
        <span class="face-elo">${escapeHtml(eloLabel(player))}</span>
        <span class="face-stats">
          <span><span>MMR</span><b>${formatNumber(player.mmr)}</b></span>
          <span><span>WINRATE</span><b>${winrateLabel(player)}</b></span>
          <span><span>MAIN</span><b>${escapeHtml(main ? main.nome : "—")}</b></span>
        </span>
      </span>
    </span>
  </button>`;
}

function renderCover() {
  const edition = state.edition;
  setText("cover-players", state.players.length);
  setHtml(
    "cover-meta",
    `<div class="meta-item"><span>DATA</span><strong>${escapeHtml(edition.dataLabel)}</strong></div>
     <div class="meta-item"><span>ARENA</span><strong>${escapeHtml(edition.local)}</strong></div>
     <div class="meta-item"><span>FORMATO</span><strong>${escapeHtml(edition.formato)}</strong></div>
     <div class="meta-item"><span>ELENCO</span><strong>${state.players.length} JOGADORES</strong></div>`,
  );
  const faces = [...state.players].sort((a, b) => b.mmr - a.mmr).slice(0, 3);
  setHtml("cover-faces", faces.map((player) => coverFace(player)).join(""));
  setHtml(
    "outro-meta",
    `<div><span>DATA</span><strong>${escapeHtml(edition.dataLabel)}</strong></div>
     <div><span>LOCAL</span><strong>${escapeHtml(edition.local)}</strong></div>
     <div><span>FORMATO</span><strong>${escapeHtml(edition.formato)}</strong></div>`,
  );
}

function renderOutro() {
  const node = document.getElementById("outro-art");
  if (!node) return;
  const captains = state.players.filter((player) => player.capitao).slice(0, 2);
  const pair =
    captains.length === 2 ? captains : [...state.players].sort((a, b) => b.mmr - a.mmr).slice(0, 2);
  if (pair.length < 2) {
    node.innerHTML = "";
    return;
  }
  node.innerHTML = `<div class="faceoff">
    <span class="faceoff-tag">CAPITÃO X CAPITÃO</span>
    <div class="fighter left" data-tier="${escapeHtml(pair[0].tier || "UNRANKED")}">
      ${imgTag(pair[0], "fighter-photo")}
      <div class="fighter-info">
        <span>${ROLE_LABEL[pair[0].rota] || pair[0].rota}</span>
        <strong>${escapeHtml(pair[0].nome)}</strong>
        <em>${escapeHtml(eloLabel(pair[0]))}</em>
      </div>
    </div>
    <div class="faceoff-vs">VS</div>
    <div class="fighter right" data-tier="${escapeHtml(pair[1].tier || "UNRANKED")}">
      ${imgTag(pair[1], "fighter-photo")}
      <div class="fighter-info">
        <span>${ROLE_LABEL[pair[1].rota] || pair[1].rota}</span>
        <strong>${escapeHtml(pair[1].nome)}</strong>
        <em>${escapeHtml(eloLabel(pair[1]))}</em>
      </div>
    </div>
  </div>`;
}

function renderRoster() {
  const ordered = [...state.players].sort((a, b) => {
    const roleDiff = ROLE_ORDER.indexOf(a.rota) - ROLE_ORDER.indexOf(b.rota);
    if (roleDiff !== 0) return roleDiff;
    return b.mmr - a.mmr;
  });
  setHtml("roster-grid", ordered.map(rosterCard).join(""));
}

const ROLE_ORDER = ["TOP", "JUNGLE", "MID", "ADC", "SUPPORT"];

function renderInsights() {
  const players = [...state.players].sort((a, b) => b.mmr - a.mmr);
  const top = players[0];
  const low = players[players.length - 1];
  const media = players.reduce((sum, player) => sum + player.mmr, 0) / Math.max(1, players.length);
  const withGames = players.filter((player) => Number(player.wins) + Number(player.losses) > 0);
  const bestWin = [...withGames].sort((a, b) => b.winrate - a.winrate)[0] || top;
  const bestLevel = [...players].sort((a, b) => b.nivel - a.nivel)[0] || top;
  const heroNode = document.getElementById("insight-hero");
  if (heroNode) heroNode.dataset.tier = top.tier || "UNRANKED";

  setHtml(
    "insight-hero",
    `<div class="panel-title">MAIOR MMR<span>${escapeHtml(eloLabel(top))}</span></div>
     <div class="hero-body">
       <div class="hero-portrait">
         ${imgTag(top, "hero-photo")}
         <img class="hero-emblem" src="${emblemOf(top)}" alt="">
       </div>
       <div class="hero-right">
         <div class="hero-copy">
           <span class="hero-name">${escapeHtml(top.nome)}</span>
           <div class="hero-number">${formatNumber(top.mmr)}</div>
           <div class="hero-tags">
             ${roleChip(top)}
             <span class="hero-elo">${escapeHtml(eloLabel(top))}</span>
           </div>
           <span class="hero-sub">${mainOf(top) ? escapeHtml(mainOf(top).nome) : "—"} - ${winrateLabel(top)} WR - NÍVEL ${formatNumber(top.nivel)}</span>
           <div class="hero-champs">${champIcons(top, 3)}</div>
         </div>
         <div class="hero-mini">
           <div><span>MÉDIA DO ELENCO</span><strong>${formatNumber(media)}</strong></div>
           <div><span>MENOR MMR</span><strong>${formatNumber(low.mmr)}</strong></div>
           <div><span>MAIOR NÍVEL</span><strong>${formatNumber(bestLevel.nivel)}</strong></div>
         </div>
       </div>
     </div>`,
  );

  const counts = new Map();
  players.forEach((player) => {
    const tier = player.tier || "UNRANKED";
    counts.set(tier, (counts.get(tier) || 0) + 1);
  });
  const maxCount = Math.max(1, ...counts.values());
  const rankRows = TIER_ORDER.filter((tier) => counts.has(tier))
    .map(
      (tier) => `<div class="rank-row"><span>${TIER_LABEL[tier]}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((counts.get(tier) / maxCount) * 100)}%"></div></div>
        <strong>${counts.get(tier)}</strong></div>`,
    )
    .join("");
  setHtml("rank-dist", `<div class="panel-title">DISTRIBUIÇÃO DE ELOS<span>${players.length} CONTAS</span></div><div class="rank-list">${rankRows}</div>`);

  const mostPoints = [...players].sort(
    (a, b) => (b.mains || []).reduce((sum, main) => sum + main.pts, 0) - (a.mains || []).reduce((sum, main) => sum + main.pts, 0),
  )[0];
  const totalPoints = (mostPoints.mains || []).reduce((sum, main) => sum + main.pts, 0);
  setHtml(
    "curiosities",
    `<div class="panel-title">CURIOSIDADES<span>PERFIL</span></div>
     <div class="curiosity-list">
       <div class="curiosity">${imgTag(bestWin, "curiosity-photo")}<div><span>MELHOR WINRATE</span><strong>${escapeHtml(bestWin.nome)}</strong></div><em>${formatPct(bestWin.winrate)}</em></div>
       <div class="curiosity">${imgTag(mostPoints, "curiosity-photo")}<div><span>MAIS PONTOS DE MAESTRIA</span><strong>${escapeHtml(mostPoints.nome)}</strong></div><em>${formatCompact(totalPoints)}</em></div>
       <div class="curiosity">${imgTag(bestLevel, "curiosity-photo")}<div><span>MAIOR NÍVEL</span><strong>${escapeHtml(bestLevel.nome)}</strong></div><em>${formatNumber(bestLevel.nivel)}</em></div>
     </div>`,
  );

  const maxMmr = top.mmr || 1;
  const bars = players
    .map(
      (player) => `<div class="mmr-item"><span class="name">${escapeHtml(player.nome)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((player.mmr / maxMmr) * 100)}%"></div></div>
        <strong>${formatNumber(player.mmr)}</strong></div>`,
    )
    .join("");
  setHtml("mmr-bars", `<div class="panel-title">MMR DO ELENCO<span>RANKING INTERNO</span></div><div class="mmr-list">${bars}</div>`);
}

function teamMarkup(team, variant) {
  const captain = team.jogadores.find((player) => player.capitao);
  const slots = ROLE_ORDER.map((role) => {
    const player = team.jogadores.find((item) => item.rota === role);
    if (!player) {
      return `<div class="slot empty"><span class="slot-frame"><span class="slot-face"></span></span><div class="slot-info"><div class="slot-top"><span class="slot-name">—</span></div><div class="slot-sub"><img src="${ROLE_ICON[role]}" alt="">${ROLE_LABEL[role]}</div></div></div>`;
    }
    const main = mainOf(player);
    return `<div class="slot" data-tier="${escapeHtml(player.tier || "UNRANKED")}">
      <span class="slot-frame">${imgTag(player, "slot-face")}<img class="slot-emblem" src="${emblemOf(player)}" alt=""></span>
      <div class="slot-info">
        <div class="slot-top">
          <span class="slot-name">${escapeHtml(player.nome)}</span>
          ${player.capitao ? '<span class="slot-cap">CAP.</span>' : ""}
          <span class="slot-mmr">${formatNumber(player.mmr)}</span>
        </div>
        <div class="slot-sub">
          <span class="slot-role-line"><img src="${ROLE_ICON[role]}" alt="">${ROLE_LABEL[role]} - ${escapeHtml(eloLabel(player))}</span>
          ${champIcons(player, 3)}
        </div>
        <div class="slot-metrics">
          <span>${escapeHtml(main ? main.nome : "Sem main")}</span>
          <span>${winrateLabel(player)} WR</span>
          <span>NÍVEL ${formatNumber(player.nivel)}</span>
        </div>
      </div>
    </div>`;
  }).join("");
  return `<div class="team-head">
      <div><span class="team-kicker">${variant === "blue" ? "TIME AZUL" : "TIME VERMELHO"}${captain ? ` · CAP. ${escapeHtml(captain.nome.toUpperCase())}` : ""}</span>
      <div class="team-name">${variant === "blue" ? "AZUL" : "VERMELHO"}</div></div>
      <div class="team-total"><strong>${formatNumber(team.mmr)}</strong><span>MMR TOTAL</span></div>
    </div>
    <div class="team-slots">${slots}</div>`;
}

function renderDraft() {
  if (!state.teams) state.teams = generateDraft(state.players);
  const teams = state.teams;
  const blue = document.getElementById("team-a");
  const red = document.getElementById("team-b");
  if (blue) blue.innerHTML = teamMarkup(teams.teamA, "blue");
  if (red) red.innerHTML = teamMarkup(teams.teamB, "red");
  const probA = Math.round(teams.teamA.prob * 100);
  const probB = 100 - probA;
  const barA = document.getElementById("prob-a");
  const barB = document.getElementById("prob-b");
  if (barA) barA.style.width = `${probA}%`;
  if (barB) barB.style.width = `${probB}%`;
  setText("prob-a-label", `AZUL ${probA}%`);
  setText("prob-b-label", `VERMELHO ${probB}%`);
  setHtml(
    "draft-mmrs",
    `<span>MÉDIA AZUL <strong>${formatNumber(teams.mediaA)}</strong></span><span>MÉDIA VERMELHA <strong>${formatNumber(teams.mediaB)}</strong></span>`,
  );
  setText("draft-note", "Capitães fixos, uma vaga por rota e times equilibrados por MMR. Sorteie de novo até a resenha concordar.");
}

function duelSide(player, side) {
  if (!player) {
    return `<div class="duel-side ${side}"><span class="duel-face"></span><div class="duel-text"><div class="duel-name">—</div><div class="duel-meta">sem jogador</div></div></div>`;
  }
  return `<div class="duel-side ${side}" data-tier="${escapeHtml(player.tier || "UNRANKED")}">
    <span class="duel-portrait">${imgTag(player, "duel-face")}<img class="duel-emblem" src="${emblemOf(player)}" alt=""></span>
    <div class="duel-text">
      <div class="duel-name">${escapeHtml(player.nome)}${player.capitao ? ' <em class="duel-cap">CAP.</em>' : ""}</div>
      <div class="duel-elo">${escapeHtml(eloLabel(player))}</div>
      <div class="duel-meta"><span>${formatNumber(player.mmr)} MMR</span><span>${winrateLabel(player)} WR</span><span>NÍVEL ${formatNumber(player.nivel)}</span></div>
      <div class="duel-champs">${champIcons(player, 3)}</div>
    </div>
  </div>`;
}

function renderDuels() {
  if (!state.teams) state.teams = generateDraft(state.players);
  const duels = buildDuels(state.teams);
  const markup = duels
    .map((duel) => {
      const mmrA = duel.a ? duel.a.mmr : 0;
      const mmrB = duel.b ? duel.b.mmr : 0;
      const probA = winProbability(mmrA, mmrB);
      const diff = Math.round(Math.abs(mmrA - mmrB));
      const label = !duel.b
        ? "SEM ADVERSÁRIO"
        : probA >= 0.5
          ? `AZUL +${diff} MMR`
          : `VERMELHO +${diff} MMR`;
      return `<div class="duel">
        ${duelSide(duel.a, "")}
        <div class="duel-mid">
          <div class="duel-role"><img src="${ROLE_ICON[duel.rota] || ROLE_ICON.MID}" alt="">${ROLE_LABEL[duel.rota] || duel.rota}</div>
          <div class="duel-adv"><i class="left" style="width:${Math.round(probA * 100)}%"></i><i class="right" style="width:${100 - Math.round(probA * 100)}%"></i></div>
          <div class="duel-adv-label">${label}</div>
        </div>
        ${duelSide(duel.b, "right")}
      </div>`;
    })
    .join("");
  setHtml("duels", markup);
}

function predictionCard(icon, title, name, text, player) {
  return `<div class="prediction-card">
    <div class="prediction-icon">${icon}</div>
    <div><h3>${title}</h3><p>${text}</p></div>
    <div class="prediction-player">${player ? imgTag(player, "prediction-photo") : ""}<div><strong>${escapeHtml(name)}</strong></div></div>
  </div>`;
}

const ICONS = {
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 L15 9 L22 9.5 L16.5 14.5 L18.5 22 L12 18 L5.5 22 L7.5 14.5 L2 9.5 L9 9 Z"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="currentColor"><use href="#crown-mark"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 L4 14 H11 L10 22 L20 9 H13 Z"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 L20 5 V12 C20 17 16.5 20.5 12 22 C7.5 20.5 4 17 4 12 V5 Z"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12 C5 6 8.5 4 12 4 C15.5 4 19 6 22 12 C19 18 15.5 20 12 20 C8.5 20 5 18 2 12 Z"/><circle cx="12" cy="12" r="3"/></svg>',
};

function renderPredictions() {
  const players = [...state.players].sort((a, b) => b.mmr - a.mmr);
  const top = players[0];
  const challenger = players.find((player) => player.nome !== top.nome) || top;
  const lowest = players[players.length - 1];
  const withGames = players.filter((player) => Number(player.wins) + Number(player.losses) > 0);
  const bestWin = [...withGames].sort((a, b) => b.winrate - a.winrate)[0] || top;
  const newcomer =
    [...players].filter((player) => player.tier === "UNRANKED").sort((a, b) => b.nivel - a.nivel)[0] ||
    players[players.length - 2] ||
    lowest;
  const midA = state.teams ? state.teams.teamA.jogadores.find((player) => player.rota === "MID") : null;
  const midB = state.teams ? state.teams.teamB.jogadores.find((player) => player.rota === "MID") : null;
  const duels = state.teams ? buildDuels(state.teams) : [];
  const closest = [...duels]
    .filter((duel) => duel.a && duel.b && duel.rota !== "MID")
    .sort((a, b) => Math.abs(a.a.mmr - a.b.mmr) - Math.abs(b.a.mmr - b.b.mmr))[0];

  const cards = [
    predictionCard(ICONS.star, "FAVORITO AO TÍTULO", top.nome, `Maior MMR do elenco e referência técnica da noite.`, top),
    predictionCard(ICONS.crown, "DESAFIANTE AO TÍTULO", challenger.nome, `Segundo maior MMR. Tem MMR e repertório para incomodar o favorito.`, challenger),
    predictionCard(ICONS.bolt, "POSSÍVEL ZEBRA", bestWin.nome, `Melhor winrate entre quem tem histórico. MMR baixo, impacto alto.`, bestWin),
    predictionCard(
      ICONS.target,
      "DUELO DE MID",
      midA && midB ? `${midA.nome} x ${midB.nome}` : "Rota central",
      midA && midB
        ? `Diferença de ${formatNumber(Math.abs(midA.mmr - midB.mmr))} MMR. A rota que dita o ritmo.`
        : "A rota central costuma decidir o mapa.",
      midA || top,
    ),
    predictionCard(ICONS.eye, "A REVELAÇÃO", newcomer.nome, `Sem elo no ranqueado, mas com nível para surpreender a mesa.`, newcomer),
    predictionCard(
      ICONS.shield,
      "DUELO MAIS EQUILIBRADO",
      closest ? `${closest.a.nome} x ${closest.b.nome}` : "Lane a lane",
      closest
        ? `${ROLE_LABEL[closest.rota] || closest.rota} com apenas ${formatNumber(Math.abs(closest.a.mmr - closest.b.mmr))} MMR de diferença.`
        : "Todo confronto tem uma história.",
      closest ? closest.a : top,
    ),
  ];
  setHtml("predictions", cards.join(""));

  if (!state.teams) state.teams = generateDraft(state.players);
  const favorite = state.teams.teamA.prob >= state.teams.teamB.prob ? state.teams.teamA : state.teams.teamB;
  const favoriteProb = Math.round(favorite.prob * 100);
  const underdog = favorite === state.teams.teamA ? state.teams.teamB : state.teams.teamA;
  setHtml(
    "verdict",
    `<div class="verdict-copy"><h3>${escapeHtml(favorite.nome.toUpperCase())} é o favorito.</h3>
      <p>Vantagem construída no MMR total. ${escapeHtml(underdog.nome)} precisa vencer os duelos de rota para virar o jogo.</p></div>
     <div class="verdict-prob">${favoriteProb}%<span>CHANCE DE VITÓRIA</span></div>`,
  );
}

function podiumMarkup(items, isHistory = false) {
  const order = [items[1], items[0], items[2]];
  const places = ["2º", "1º", "3º"];
  return order
    .map((item, index) => {
      if (!item) return "";
      const player = playerByName(item.nome);
      const photoHtml = isHistory
        ? memberPhoto(item.nome, "podium-photo")
        : imgTag(player || item, "podium-photo");
      const nameLabel = isHistory ? historyPlayerName(item.nome) : item.nome;
      const absentHtml = isHistory ? absentMark(item.nome) : "";
      return `<div class="podium-item ${index === 1 ? "first" : ""}">
        ${photoHtml}
        <span class="podium-place">${places[index]}</span>
        <span class="podium-name">${escapeHtml(nameLabel)}</span>
        ${absentHtml}
        <span class="podium-points">${formatNumber(item.pontos)} PTS</span>
      </div>`;
    })
    .join("");
}

function renderNostalgia() {
  const history = state.history;
  const champion = history.classificacao.find((item) => item.nome === history.campeao) || history.podio[0];
  const bagre = history.classificacao.find((item) => item.nome === history.bagre) || history.classificacao[history.classificacao.length - 1];
  const championOld = previousByName(history.campeao);

  setHtml(
    "champ-2025",
    `<div class="panel-title">CAMPEÃO 2025<span>${formatNumber(history.partidas)} PARTIDAS</span></div>
     <div class="champ-body">
       ${memberPhoto(history.campeao, "champ-photo")}
       <div class="champ-copy">
         <span class="eyebrow">O TRONO TEM DONO</span>
         <h3>${escapeHtml(historyPlayerName(history.campeao))}</h3>
         <span class="champ-elo">${escapeHtml(championOld ? eloLabel(championOld) : "Campeão 2025")}</span>
         <p>Campeão da edição passada com ${formatPct(champion.winrate)} de aproveitamento.</p>
         <div class="champ-points">
           <div><span>PONTOS</span><strong>${formatNumber(champion.pontos)}</strong></div>
           <div><span>MVPS</span><strong>${formatNumber(champion.mvps)}</strong></div>
           <div><span>KDA</span><strong>${formatDecimal(champion.kda, 2)}</strong></div>
         </div>
       </div>
     </div>`,
  );

  setHtml(
    "nostalgia-stats",
    `<div class="panel-title">NÚMEROS DE 2025<span>HISTÓRICO</span></div>
     <div class="hero-mini">
       <div><span>PARTIDAS</span><strong>${formatNumber(history.partidas)}</strong></div>
       <div><span>JOGADORES</span><strong>${formatNumber(history.classificacao.length)}</strong></div>
       <div><span>MVPS DO CAMPEÃO</span><strong>${formatNumber(champion.mvps)}</strong></div>
       <div><span>MAIOR SCORE</span><strong>${formatDecimal(history.recordes.maiorScore.melhorScore, 1)}</strong></div>
       <div><span>MAIS KILLS</span><strong>${formatNumber(history.recordes.maisKills.kills)}</strong></div>
       <div><span>BAGRE</span><strong>${escapeHtml(historyPlayerName(bagre.nome))}</strong></div>
     </div>
     <p class="format-note">${escapeHtml(historyPlayerName(champion.nome))} varreu a edição. ${escapeHtml(historyPlayerName(bagre.nome))} terminou com ${formatNumber(bagre.bagres)} bagres e ${formatNumber(bagre.pontos)} pontos.</p>`,
  );

  setHtml("podium-2025", `<div class="panel-title">PÓDIO 2025<span>TOP 3</span></div><div class="podium">${podiumMarkup(history.podio, true)}</div>`);

  const entries = history.classificacao.map((item, index) => ({ item, pos: index + 1 }));
  const hallEntries = entries.slice(0, 5);
  const rows = hallEntries
    .map(
      ({ item, pos }) => `<tr>
        <td><span class="pos ${pos === 1 ? "gold" : pos === 2 ? "silver" : pos === 3 ? "bronze" : ""}">${pos}</span></td>
        <td class="name"><span class="table-player">${memberPhoto(item.nome, "table-photo")}${escapeHtml(historyPlayerName(item.nome))}${absentMark(item.nome)}</span></td>
        <td class="points">${formatNumber(item.pontos)}</td>
        <td>${item.jogos}</td>
        <td>${item.vitorias}</td>
        <td>${formatDecimal(item.kda, 2)}</td>
        <td>${item.mvps}</td>
        <td>${item.bagres}</td>
      </tr>`,
    )
    .join("");
  setHtml(
    "hall-2025",
    `<div class="panel-title">CLASSIFICAÇÃO 2025<span>TOP 5</span></div>
     <div class="scroll-x"><table class="data-table">
       <thead><tr><th>#</th><th>JOGADOR</th><th>PTS</th><th>J</th><th>V</th><th>KDA</th><th>MVP</th><th>BAGRE</th></tr></thead>
       <tbody>${rows}</tbody>
     </table></div>`,
  );
}


function deltaChip(delta) {
  if (delta === null) return '<span class="evo-delta new">NOVO</span>';
  const rounded = Math.round(delta * 10) / 10;
  if (rounded === 0) return '<span class="evo-delta flat">0 MMR</span>';
  const sign = rounded > 0 ? "+" : "−";
  const kind = rounded > 0 ? "up" : "down";
  return `<span class="evo-delta ${kind}">${sign}${formatDecimal(Math.abs(rounded), 1)} MMR</span>`;
}

function renderEvolution() {
  const summaryNode = document.getElementById("evolution-summary");
  const listNode = document.getElementById("evolution-list");
  if (!summaryNode || !listNode) return;
  const previous = state.previous || [];
  if (!previous.length) {
    setHtml("evolution-summary", '<div class="panel-title">SEM HISTÓRICO<span>2025</span></div><div class="empty-state"><p>O snapshot de 2025 não está disponível.</p></div>');
    setHtml("evolution-list", "");
    return;
  }
  const entries = state.players.map((player) => {
    const old = previousAccountFor(player);
    return { player, old, delta: old ? Math.round((player.mmr - old.mmr) * 10) / 10 : null };
  });
  const returning = entries.filter((entry) => entry.old).sort((a, b) => b.delta - a.delta);
  const newcomers = entries.filter((entry) => !entry.old);
  const left = previous.filter((old) => !state.players.some((player) => previousAccountFor(player) === old));
  const leftTags = left
    .map((old) => {
      const reused = state.players.some((player) => player.nome.toLowerCase() === old.nome.toLowerCase());
      const label = reused && old.nick ? `${old.nome} (${old.nick.split("#")[0]})` : old.nome;
      return `<span class="chip red">SAIU · ${escapeHtml(label)}</span>`;
    })
    .join("");
  const mediaOld = previous.reduce((sum, player) => sum + (Number(player.mmr) || 0), 0) / previous.length;
  const mediaNew = state.players.reduce((sum, player) => sum + (Number(player.mmr) || 0), 0) / Math.max(1, state.players.length);
  const high = returning[0];
  const low = returning[returning.length - 1];

  setHtml(
    "evolution-summary",
    `<div class="panel-title">RESUMO DA EVOLUÇÃO<span>MMR</span></div>
     <div class="hero-mini">
       <div><span>MÉDIA 2025</span><strong>${formatNumber(mediaOld)}</strong></div>
       <div><span>MÉDIA 2026</span><strong>${formatNumber(mediaNew)}</strong></div>
       <div><span>MAIOR ALTA</span><strong>${high ? escapeHtml(high.player.nome) : "—"}</strong></div>
       <div><span>MAIOR QUEDA</span><strong>${low ? escapeHtml(low.player.nome) : "—"}</strong></div>
     </div>
     <div class="evo-tags">
       ${newcomers.map((entry) => `<span class="chip cyan">ESTREIA · ${escapeHtml(entry.player.nome)}</span>`).join("")}
       ${leftTags}
     </div>
     <p class="format-note">Comparação entre o snapshot de 2025 e o elenco de 2026. ${returning.length} jogadores repetem a edição.</p>`,
  );

  const rows = [...entries]
    .sort((a, b) => (b.delta ?? -999) - (a.delta ?? -999))
    .map((entry) => {
      const { player, old, delta } = entry;
      const oldElo = old ? eloLabel(old) : "Sem dados";
      const oldMain = old ? mainOf(old) : null;
      const newMain = mainOf(player);
      const roleChange = old && old.rota !== player.rota;
      return `<div class="evo-row">
        ${imgTag(player, "evo-photo")}
        <div class="evo-id">
          <strong>${escapeHtml(player.nome)}</strong>
          <span>${roleChip(player)}${roleChange ? `<em class="evo-role-old">era ${ROLE_LABEL[old.rota] || old.rota}</em>` : ""}</span>
        </div>
        <div class="evo-mains"><span>${oldMain ? escapeHtml(oldMain.nome) : "—"}</span><i>→</i><span>${newMain ? escapeHtml(newMain.nome) : "—"}</span></div>
        <div class="evo-compare">
          <span class="evo-past">${escapeHtml(oldElo)}<em>${old ? formatNumber(old.mmr) : "—"}</em></span>
          <i>→</i>
          <span class="evo-now">${escapeHtml(eloLabel(player))}<em>${formatNumber(player.mmr)}</em></span>
        </div>
        ${deltaChip(delta)}
      </div>`;
    })
    .join("");

  setHtml(
    "evolution-list",
    `<div class="panel-title">JOGADOR A JOGADOR<span>2025 → 2026</span></div>
     <div class="evo-list">${rows}</div>`,
  );
}

function renderFormat() {
  const rules = state.edition.regras;
  setHtml(
    "format-grid",
    `<div class="format-card">
      <span class="eyebrow">A NOITE</span>
      <h3>3 séries MD3</h3>
      <p class="format-note">Dez jogadores divididos em dois times. Cada série é melhor de três e vale cartão de visita para a resenha.</p>
      <div class="rule-list">
        <div class="rule"><span>Jogadores</span><strong>${state.players.length}</strong></div>
        <div class="rule"><span>Times</span><strong>2</strong></div>
        <div class="rule"><span>Séries</span><strong>3</strong></div>
      </div>
    </div>
    <div class="format-card">
      <span class="eyebrow">PONTUAÇÃO</span>
      <h3>Pontos por partida</h3>
      <p class="format-note">O ranking soma o desempenho individual em cada jogo. Ganhar é bom. Ser MVP é melhor ainda.</p>
      <div class="rule-list">
        <div class="rule"><span>Vitória</span><strong>+${rules.vitoria}</strong></div>
        <div class="rule"><span>MVP da partida</span><strong>+${rules.mvp}</strong></div>
        <div class="rule negative"><span>Bagre da partida</span><strong>${rules.bagre}</strong></div>
      </div>
    </div>
    <div class="format-card plain">
      <span class="eyebrow">PERFORMANCE</span>
      <h3>Nota do jogo</h3>
      <div class="formula"><b>K</b> × ${rules.score.kill} + <b>A</b> × ${rules.score.assist} + <b>D</b> × ${rules.score.death}<br>
      + dano/1000 + farm/10 + visão × ${formatDecimal(rules.score.visao, 1)}<br>
      + vitória × ${rules.score.vitoria}</div>
      <p class="format-note">A nota define o MVP e o bagre automáticos, mas o lançamento manual sempre tem a palavra final.</p>
    </div>
    <div class="format-card">
      <span class="eyebrow">DRAFT</span>
      <h3>Times equilibrados</h3>
      <p class="format-note">Os capitães são fixos e cada time recebe uma vaga por rota. O sorteio equilibra o MMR total.</p>
      <div class="rule-list">
        <div class="rule"><span>Capitães</span><strong>2</strong></div>
        <div class="rule"><span>Rotas por time</span><strong>5</strong></div>
        <div class="rule"><span>Critério</span><strong>MMR</strong></div>
      </div>
    </div>`,
  );
}

function matchWinner(match) {
  if (match.vencedor === "a") return "Time Azul";
  if (match.vencedor === "b") return "Time Vermelho";
  const winsA = match.jogadores.filter((item) => item.win).length;
  return winsA >= match.jogadores.length / 2 ? "Time Azul" : "Time Vermelho";
}

function formatDate(value) {
  if (!value) return "—";
  const parts = String(value).split("-");
  if (parts.length !== 3) return value;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function rankingTable(ranking) {
  const rows = ranking
    .map(
      (item, index) => `<tr>
        <td><span class="pos ${index === 0 ? "gold" : index === 1 ? "silver" : index === 2 ? "bronze" : ""}">${index + 1}</span></td>
        <td class="name">${escapeHtml(item.nome)}</td>
        <td class="points">${formatNumber(item.pontos)}</td>
        <td>${item.jogos}</td>
        <td>${item.vitorias}</td>
        <td>${formatPct(item.winrate)}</td>
        <td>${formatDecimal(item.kda, 2)}</td>
        <td>${item.mvps}</td>
        <td>${item.bagres}</td>
        <td>${formatDecimal(item.scoreMedio, 1)}</td>
      </tr>`,
    )
    .join("");
  return `<div class="panel-title">CLASSIFICAÇÃO FINAL<span>${ranking.length} JOGADORES</span></div>
    <div class="scroll-x"><table class="data-table">
      <thead><tr><th>#</th><th>JOGADOR</th><th>PTS</th><th>J</th><th>V</th><th>WR</th><th>KDA</th><th>MVP</th><th>BAGRE</th><th>MÉDIA</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="format-note">Vitória +10 · MVP +20 · Bagre −10 · Desempate por vitórias e KDA.</p>`;
}

function emptyAward(title, message) {
  return `<div class="empty-state"><svg class="owl"><use href="#owl-mark"/></svg><h3>${title}</h3><p>${message}</p><button class="btn primary" data-editor>LANÇAR RESULTADOS</button></div>`;
}

function awardMarkup(kind, player, stats, reason) {
  const isBagre = kind === "bagre";
  return `<div class="award-hero ${isBagre ? "award-bagre" : ""}">
    <div class="award-photo-wrap">
      ${imgTag(player, "award-photo")}
      <img class="award-emblem" src="assets/elos/${tierSlug(player.tier)}.webp" alt="">
    </div>
    <div class="award-copy">
      <span class="eyebrow">${isBagre ? "BAGRE DA NOITE · 2026" : "MVP DA NOITE · 2026"}</span>
      <h2>${isBagre ? "O BAGRE" : "O MVP"}<br><span>${escapeHtml(player.nome.toUpperCase())}</span></h2>
      <div class="award-reason">${reason}</div>
      <div class="award-stats">${stats}</div>
    </div>
  </div>`;
}

function numberCard(label, value, player) {
  return `<div class="number-card" data-tier="${escapeHtml(player.tier || "UNRANKED")}"><span class="label">${label}</span><span class="value">${value}</span><span class="who">${escapeHtml(player.nome)}</span><img class="number-emblem" src="${emblemOf(player)}" alt="">${imgTag(player, "number-photo")}</div>`;
}

function bestBy(list, metric, tie = "skill") {
  const isBagre = tie === "bagre";
  return [...list].sort((a, b) => {
    const diff = metric(b) - metric(a);
    if (diff !== 0) return diff;
    const pointsDiff = isBagre ? a.pontos - b.pontos : b.pontos - a.pontos;
    if (pointsDiff !== 0) return pointsDiff;
    const kdaDiff = isBagre ? a.kda - b.kda : b.kda - a.kda;
    if (kdaDiff !== 0) return kdaDiff;
    const winsDiff = isBagre ? a.vitorias - b.vitorias : b.vitorias - a.vitorias;
    if (winsDiff !== 0) return winsDiff;
    const scoreDiff = isBagre ? a.scoreTotal - b.scoreTotal : b.scoreTotal - a.scoreTotal;
    if (scoreDiff !== 0) return scoreDiff;
    return a.nome.localeCompare(b.nome);
  })[0];
}

function posEntry(id) {
  return state.pos ? state.pos.jogadores.find((item) => item.id === id) || null : null;
}

function posPlayer(id) {
  const entry = posEntry(id);
  return playerById(id) || (entry ? playerByName(entry.nome) : null);
}

function officialPodium(entries) {
  const order = [entries[1], entries[0], entries[2]].filter(Boolean);
  return `<div class="podium">${order
    .map((entry) => {
      const player = posPlayer(entry.id);
      const place = entry.rank === 1 ? "1º" : entry.rank === 2 ? "2º" : "3º";
      return `<div class="podium-item ${entry.rank === 1 ? "first" : ""}">
        ${imgTag(player, "podium-photo")}
        <span class="podium-place">${place}</span>
        <span class="podium-name">${escapeHtml(entry.nome)}</span>
        <span class="podium-points">${formatDecimal(entry.eficiencia, 2)} EFIC.</span>
      </div>`;
    })
    .join("")}</div>`;
}

function officialSeriesCard(serie, games) {
  const side = serie.vencedor === "Rodolfo" ? "azul" : "vermelho";
  const played = serie.jogos.map((id) => games.find((item) => item.id === id)).filter(Boolean);
  const kills = played.reduce(
    (acc, game) => ({ azul: acc.azul + game.abates.azul, vermelho: acc.vermelho + game.abates.vermelho }),
    { azul: 0, vermelho: 0 },
  );
  const gold = played.reduce(
    (acc, game) => ({ azul: acc.azul + game.ouro.azul, vermelho: acc.vermelho + game.ouro.vermelho }),
    { azul: 0, vermelho: 0 },
  );
  const towers = played.reduce(
    (acc, game) => ({ azul: acc.azul + game.torres.azul, vermelho: acc.vermelho + game.torres.vermelho }),
    { azul: 0, vermelho: 0 },
  );
  const chips = serie.jogos
    .map((id) => {
      const game = games.find((item) => item.id === id);
      if (!game) return "";
      const label = game.tecnica ? `${game.id.toUpperCase()}*` : game.id.toUpperCase();
      const stateClass = game.resultado === "V" ? "win" : "loss";
      const title = game.tecnica ? ` title="${escapeHtml(game.nota)}"` : "";
      return `<span class="series-game ${stateClass}${game.tecnica ? " tech" : ""}"${title}><b>${label}</b>${game.resultado}</span>`;
    })
    .join("");
  const highlights = played
    .flatMap((game) => game.destaques.map((text) => ({ game: game.id.toUpperCase(), text })))
    .slice(0, 3)
    .map((item) => `<em><b>${item.game}</b>${escapeHtml(item.text)}</em>`)
    .join("");
  return `<article class="series-card ${side}">
    <header>
      <span>${escapeHtml(serie.nome)}</span>
      <strong>${escapeHtml(serie.placar)}</strong>
    </header>
    <div class="series-duel"><span class="blue">Rodolfo</span><em>×</em><span class="red">Arthur</span></div>
    <p class="series-winner">Vencedor: <strong>${escapeHtml(serie.vencedor)}</strong></p>
    <div class="series-games">${chips}</div>
    <div class="series-stats">
      <div><span>ABATES</span><strong class="blue">${kills.azul}</strong><em>–</em><strong class="red">${kills.vermelho}</strong></div>
      <div><span>TORRES</span><strong class="blue">${towers.azul}</strong><em>–</em><strong class="red">${towers.vermelho}</strong></div>
      <div><span>OURO</span><strong class="blue">${formatCompact(gold.azul)}</strong><em>–</em><strong class="red">${formatCompact(gold.vermelho)}</strong></div>
    </div>
    <div class="series-highlights"><span>DESTAQUES</span>${highlights}</div>
    <p class="series-note">${escapeHtml(serie.resumo)}</p>
  </article>`;
}

function gameResultChip(game) {
  const win = game.resultado === "V";
  return `<span class="game-result ${win ? "win" : "loss"}${game.tecnica ? " tech" : ""}"${game.tecnica ? ` title="${escapeHtml(game.nota)}"` : ""}>${win ? "VITÓRIA" : "DERROTA"}${game.tecnica ? "*" : ""}</span>`;
}

function officialGamesTable(pos) {
  const rows = pos.jogos
    .map(
      (game) => `<tr>
        <td class="name">${game.id.toUpperCase()}</td>
        <td>S${game.serie}</td>
        <td>${escapeHtml(game.duracao)}</td>
        <td>${gameResultChip(game)}</td>
        <td><span class="game-score blue">${game.abates.azul}</span>–<span class="game-score red">${game.abates.vermelho}</span></td>
        <td>${game.torres.azul}–${game.torres.vermelho}</td>
        <td>${formatCompact(game.ouro.azul)}–${formatCompact(game.ouro.vermelho)}</td>
        <td class="game-highlight">${escapeHtml(game.destaques.join(" · "))}</td>
      </tr>`,
    )
    .join("");
  return `<div class="panel-title">PLACAR DOS JOGOS<span>AZUL × VERMELHO</span></div>
    <div class="scroll-x"><table class="data-table games-table">
      <thead><tr><th>JOGO</th><th>SÉRIE</th><th>DURAÇÃO</th><th>RESULTADO</th><th>ABATES</th><th>TORRES</th><th>OURO</th><th>DESTAQUE</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="format-note">* p9: o cliente registrou derrota no encerramento automático da lanhouse, mas o Azul venceu por KDA após bater no Nexus aos 18 minutos.</p>`;
}

function officialRanking(pos) {
  const entries = [...pos.jogadores].sort((a, b) => a.rank - b.rank);
  const rows = entries
    .map(
      (entry) => `<tr class="${entry.rank === 1 ? "is-champion" : ""}">
        <td><span class="pos ${entry.rank === 1 ? "gold" : entry.rank === 2 ? "silver" : entry.rank === 3 ? "bronze" : ""}">${entry.rank}</span></td>
        <td class="name">${escapeHtml(entry.nome)}</td>
        <td><span class="team-tag ${entry.time === "Azul" ? "blue" : "red"}">${escapeHtml(entry.time)}</span></td>
        <td>${entry.kills}/${entry.deaths}/${entry.assists}</td>
        <td>${formatDecimal(entry.kda, 2)}</td>
        <td>${formatDecimal(entry.participacao, 1)}%</td>
        <td class="points">${formatDecimal(entry.eficiencia, 2)}</td>
        <td>${formatCompact(entry.dano)}</td>
      </tr>`,
    )
    .join("");
  return `<div class="panel-title">RANKING DE EFICIÊNCIA<span>${entries.length} JOGADORES</span></div>
    <div class="scroll-x"><table class="data-table">
      <thead><tr><th>#</th><th>JOGADOR</th><th>TIME</th><th>K/D/A</th><th>KDA</th><th>PART.</th><th>EFIC.</th><th>DANO</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="format-note">Eficiência = (abates + assistências) ÷ mortes. Fonte: Rift Review 2026.</p>`;
}

function officialHighlights(pos) {
  const items = pos.premios.positivos
    .map((premio, index) => {
      const entry = posEntry(premio.id);
      return `<div class="award-row">
        <span class="pos">${index + 1}</span>
        <div class="award-row-main"><strong>${escapeHtml(entry ? entry.nome : premio.id)}</strong><span>${escapeHtml(premio.titulo)}</span></div>
        <small>${escapeHtml(premio.detalhe)}</small>
      </div>`;
    })
    .join("");
  return `<div class="panel-title">DEZ PRÊMIOS, DEZ MOTIVOS<span>RIFT REVIEW</span></div>
    <div class="awards-grid">${items}</div>`;
}

function officialProvocation(pos) {
  const provocacao = pos.provocacao;
  const champion = provocacao.vencedor === "rodolfo" ? "vitoriaRodolfo" : provocacao.vencedor === "arthur" ? "vitoriaArthur" : "empate";
  const variant = provocacao.variantes[champion] || provocacao.variantes.vitoriaRodolfo;
  const faces = ["rodolfo", "arthur"].map((id) => {
    const entry = posEntry(id);
    const player = posPlayer(id);
    const side = entry.time === "Azul" ? "azul" : "vermelho";
    return `<div class="provoca-face ${side}">
      <div class="provoca-photo">${imgTag(player, "provoca-img")}<img class="provoca-emblem" src="${emblemOf(player)}" alt=""></div>
      <span class="provoca-role">${escapeHtml(entry.time.toUpperCase())} · CAPITÃO</span>
      <strong>${escapeHtml(entry.nome)}</strong>
      <span class="provoca-elo">${escapeHtml(eloLabel(player))}</span>
    </div>`;
  });
  const anti = pos.premios.anti
    .slice(0, 3)
    .map((premio) => {
      const entry = posEntry(premio.id);
      return `<span class="provoca-anti"><b>${escapeHtml(entry ? entry.nome : premio.id)}</b>${escapeHtml(premio.titulo)}</span>`;
    })
    .join("");
  return `<div class="provoca-stage">
      ${faces[0]}
      <div class="provoca-score">
        <span>PLACAR FINAL</span>
        <strong>${pos.final.azul}<em>×</em>${pos.final.vermelho}</strong>
        <small>SÉRIES ${pos.final.seriesAzul}–${pos.final.seriesVermelho}</small>
      </div>
      ${faces[1]}
    </div>
    <div class="provoca-copy">
      <span class="eyebrow">PROVOCAÇÃO PÓS-JOGO</span>
      <h2>${escapeHtml(variant.titulo)}</h2>
      <p class="provoca-line">${escapeHtml(variant.linha)}</p>
      <div class="provoca-p9"><span>O CASO DA P9</span><p>${escapeHtml(provocacao.p9)}</p></div>
      <p class="provoca-footer">${escapeHtml(variant.rodape)}</p>
      <div class="provoca-anti">${anti}</div>
    </div>`;
}

function renderOfficialPost(pos) {
  const entries = [...pos.jogadores].sort((a, b) => a.rank - b.rank);
  const champion = entries[0];
  const championPlayer = posPlayer(champion.id);
  const bagre = entries.find((entry) => entry.id === pos.premios.bagre) || entries[entries.length - 1];
  const bagrePlayer = posPlayer(bagre.id);
  const topKills = [...entries].sort((a, b) => b.kills - a.kills)[0];
  const topDamage = [...entries].sort((a, b) => b.dano - a.dano)[0];
  const topAssists = [...entries].sort((a, b) => b.assists - a.assists)[0];
  const topFarm = [...entries].sort((a, b) => b.farm - a.farm)[0];
  const topVision = [...entries].sort((a, b) => (Number(b.visao) || 0) - (Number(a.visao) || 0))[0];
  const topDpm = [...entries].sort((a, b) => b.dpm - a.dpm)[0];

  setText("post-matches", formatNumber(pos.evento.partidas));
  setText("post-players", formatNumber(pos.evento.jogadores));
  setHtml("post-faces", entries.slice(0, 3).map((entry) => posPlayer(entry.id)).filter(Boolean).map((player) => coverFace(player)).join(""));
  setHtml(
    "post-cover-meta",
    `<div class="meta-item"><span>PLACAR FINAL</span><strong>AZUL ${pos.final.azul} × ${pos.final.vermelho} VERMELHO</strong></div>
     <div class="meta-item"><span>CAMPEÃO</span><strong>${escapeHtml(pos.final.campeao.toUpperCase())}</strong></div>
     <div class="meta-item"><span>SÉRIES</span><strong>${pos.final.seriesAzul}–${pos.final.seriesVermelho}</strong></div>`,
  );

  const empty = document.getElementById("post-empty");
  const grid = document.querySelector("#pos-classificacao .post-grid");
  if (empty) empty.classList.add("hidden");
  if (grid) grid.classList.remove("hidden");

  setHtml(
    "post-series-summary",
    `<div class="series-scoreboard">
      <div class="series-side azul"><span>AZUL · RODOLFO</span><strong>${pos.final.azul}</strong><em>JOGOS</em></div>
      <div class="series-center"><span>SÉRIES</span><strong>${pos.final.seriesAzul}–${pos.final.seriesVermelho}</strong><em>4 SÉRIES MD3</em></div>
      <div class="series-side vermelho"><span>VERMELHO · ARTHUR</span><strong>${pos.final.vermelho}</strong><em>JOGOS</em></div>
    </div>`,
  );
  setHtml("post-series", pos.series.map((serie) => officialSeriesCard(serie, pos.jogos)).join(""));

  setHtml(
    "post-games-facts",
    `<span class="game-fact"><b>${pos.jogos.length}</b> jogos</span>
     <span class="game-fact"><b>${pos.final.azul}–${pos.final.vermelho}</b> no agregado</span>
     <span class="game-fact"><b>100</b> abates na p3</span>
     <span class="game-fact"><b>p9</b> decidida por KDA</span>`,
  );
  setHtml("post-games", officialGamesTable(pos));

  setHtml("post-ranking", officialRanking(pos));
  setHtml(
    "post-podium",
    `<div class="panel-title">PÓDIO DE EFICIÊNCIA<span>TOP 3</span></div>
     ${officialPodium(entries.slice(0, 3))}
     <div class="curiosity-list">
       <div class="curiosity">${imgTag(championPlayer, "curiosity-photo")}<div><span>MVP SUPREMO</span><strong>${escapeHtml(champion.nome)}</strong></div><em>${formatDecimal(champion.eficiencia, 2)}</em></div>
       <div class="curiosity">${imgTag(bagrePlayer, "curiosity-photo")}<div><span>BAGRE SUPREMO</span><strong>${escapeHtml(bagre.nome)}</strong></div><em>${formatNumber(bagre.deaths)}</em></div>
       <div class="curiosity">${imgTag(posPlayer(topDamage.id), "curiosity-photo")}<div><span>MAIOR DANO</span><strong>${escapeHtml(topDamage.nome)}</strong></div><em>${formatCompact(topDamage.dano)}</em></div>
     </div>
     <div class="hero-mini">
       <div><span>MAIS ABATES</span><strong>${escapeHtml(topKills.nome)}</strong></div>
       <div><span>MAIS ASSISTÊNCIAS</span><strong>${escapeHtml(topAssists.nome)}</strong></div>
       <div><span>MAIS VISÃO</span><strong>${escapeHtml(topVision.nome)}</strong></div>
     </div>`,
  );

  setHtml(
    "post-mvp",
    awardMarkup(
      "mvp",
      championPlayer,
      `<div class="award-stat"><span>KDA</span><strong>${formatDecimal(champion.kda, 2)}</strong></div>
       <div class="award-stat"><span>DANO</span><strong>${formatCompact(champion.dano)}</strong></div>
       <div class="award-stat"><span>DPM</span><strong>${formatNumber(champion.dpm)}</strong></div>
       <div class="award-stat"><span>FARM</span><strong>${formatNumber(champion.farm)}</strong></div>
       <div class="award-stat"><span>MORTES</span><strong>${formatNumber(champion.deaths)}</strong></div>`,
      `${champion.kills}/${champion.deaths}/${champion.assists}, ${formatDecimal(champion.kda, 2)} de KDA, ${formatNumber(champion.dano)} de dano e ${formatNumber(champion.dpm)} de DPM. O Corujão tem dono.`,
    ),
  );

  setHtml(
    "post-bagre",
    awardMarkup(
      "bagre",
      bagrePlayer,
      `<div class="award-stat"><span>KDA</span><strong>${formatDecimal(bagre.kda, 2)}</strong></div>
       <div class="award-stat"><span>MORTES</span><strong>${formatNumber(bagre.deaths)}</strong></div>
       <div class="award-stat"><span>EFIC.</span><strong>${formatDecimal(bagre.eficiencia, 2)}</strong></div>
       <div class="award-stat"><span>DANO</span><strong>${formatCompact(bagre.dano)}</strong></div>
       <div class="award-stat"><span>JOGOS</span><strong>${formatNumber(bagre.jogos)}</strong></div>`,
      `${bagre.kills}/${bagre.deaths}/${bagre.assists}, ${formatDecimal(bagre.kda, 2)} de KDA e ${formatNumber(bagre.deaths)} mortes. A coroa que ninguém quer tem dono.`,
    ),
  );

  setHtml(
    "post-numbers",
    numberCard("MAIS ABATES", formatNumber(topKills.kills), posPlayer(topKills.id)) +
      numberCard("MAIS DANO", formatCompact(topDamage.dano), posPlayer(topDamage.id)) +
      numberCard("MAIS ASSISTÊNCIAS", formatNumber(topAssists.assists), posPlayer(topAssists.id)) +
      numberCard("MAIS FARM", formatNumber(topFarm.farm), posPlayer(topFarm.id)) +
      numberCard("MAIS VISÃO", formatNumber(topVision.visao), posPlayer(topVision.id)) +
      numberCard("MAIOR DPM", formatNumber(topDpm.dpm), posPlayer(topDpm.id)),
  );
  setHtml("post-highlights", officialHighlights(pos));
  setHtml("post-provoca", officialProvocation(pos));

  setHtml(
    "post-recap",
    `<div class="panel-title">RECAP DA EDIÇÃO<span>2026</span></div>
     <div class="recap-layout">
       <div class="recap-main">
         <div class="recap-champ" data-tier="${escapeHtml(championPlayer.tier || "UNRANKED")}">
           <div class="recap-photo-wrap">
             ${imgTag(championPlayer, "recap-photo")}
             <img class="recap-emblem" src="${emblemOf(championPlayer)}" alt="">
           </div>
           <div class="recap-id">
             <span class="eyebrow">CAMPEÃO 2026</span>
             <strong>${escapeHtml(champion.nome)}</strong>
             <span class="recap-elo">${escapeHtml(eloLabel(championPlayer))}</span>
           </div>
         </div>
         <h3>${escapeHtml(champion.nome)} é o campeão do Corujão 2026.</h3>
         <p>Foram ${pos.evento.partidas} jogos e ${pos.evento.jogadores} jogadores. O Azul de Rodolfo venceu o Vermelho de Arthur por ${pos.final.azul}–${pos.final.vermelho}, com as séries empatadas em ${pos.final.seriesAzul}–${pos.final.seriesVermelho}. LadyGaga terminou com ${formatDecimal(champion.eficiencia, 2)} de eficiência, ${formatNumber(champion.dano)} de dano e ${formatNumber(champion.deaths)} mortes; Naja Maconheira levou o bagre com ${formatNumber(bagre.deaths)} mortes.</p>
         <div class="recap-highlights">
           <span class="chip">${formatNumber(pos.times.azul.abates)} abates do Azul</span>
           <span class="chip cyan">${formatCompact(pos.times.azul.dano)} de dano</span>
           <span class="chip">${formatNumber(topAssists.assists)} assistências de ${escapeHtml(topAssists.nome)}</span>
           <span class="chip red">${formatNumber(bagre.deaths)} mortes de ${escapeHtml(bagre.nome)}</span>
         </div>
       </div>
       <aside class="recap-side">
         <div class="recap-stat"><span>JOGOS</span><strong>${formatNumber(champion.jogos)}</strong></div>
         <div class="recap-stat"><span>VITÓRIAS</span><strong>${formatNumber(champion.vitorias)}</strong></div>
         <div class="recap-stat"><span>KDA</span><strong>${formatDecimal(champion.kda, 2)}</strong></div>
         <div class="recap-stat"><span>EFICIÊNCIA</span><strong>${formatDecimal(champion.eficiencia, 2)}</strong></div>
         <div class="recap-stat wide"><span>DANO A CAMPEÕES</span><strong>${formatCompact(champion.dano)}</strong></div>
       </aside>
     </div>`,
  );
}

function mediaDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function mediaCard(item, index) {
  const isVideo = item.tipo === "video";
  const source = isVideo ? item.poster || item.src : item.src;
  return `<button class="media-card ${isVideo ? "video" : "photo"}" data-media-index="${index}" aria-label="${escapeHtml(item.titulo)}">
    <img src="${escapeHtml(source)}" alt="${escapeHtml(item.titulo)}" loading="lazy" onerror="this.src='${AVATAR}'">
    <span class="media-card-badge">${isVideo ? `▶ ${mediaDuration(item.duracao)}` : "AMPLIAR"}</span>
    <span class="media-card-copy"><strong>${escapeHtml(item.titulo)}</strong><em>${escapeHtml(item.legenda || "")}</em></span>
  </button>`;
}

function renderMedia() {
  const midia = state.midia;
  if (!midia || !Array.isArray(midia.itens)) return;
  const photos = midia.itens.map((item, index) => ({ item, index })).filter(({ item }) => item.tipo === "foto");
  const videos = midia.itens.map((item, index) => ({ item, index })).filter(({ item }) => item.tipo === "video");
  setText("post-media-photo-count", `${photos.length} REGISTROS`);
  setText("post-media-video-count", `${videos.length} CLIPES`);
  setHtml(
    "post-media-summary",
    `<span class="game-fact"><b>${photos.length}</b> fotos</span>
     <span class="game-fact"><b>${videos.length}</b> vídeos</span>
     <span class="game-fact"><b>${Math.round(videos.reduce((acc, { item }) => acc + (Number(item.duracao) || 0), 0))}s</b> de resenha</span>`,
  );
  setHtml("post-media-photos", photos.map(({ item, index }) => mediaCard(item, index)).join(""));
  setHtml("post-media-videos", videos.map(({ item, index }) => mediaCard(item, index)).join(""));
}

function renderPost() {
  if (state.pos) {
    renderOfficialPost(state.pos);
    return;
  }
  const matches = state.results.partidas;
  const ranking = buildRanking(matches);
  const played = ranking.filter((item) => item.jogos > 0);
  const has = played.length > 0;

  setText("post-matches", formatNumber(matches.length));
  setText("post-players", formatNumber(has ? uniquePlayers() : state.players.length));

  const postFaces = (has ? played.slice(0, 3) : [...state.players].sort((a, b) => b.mmr - a.mmr).slice(0, 3))
    .map((item) => playerByName(item.nome))
    .filter(Boolean);
  setHtml("post-faces", postFaces.map((player) => coverFace(player)).join(""));

  const empty = document.getElementById("post-empty");
  const grid = document.querySelector("#pos-classificacao .post-grid");
  if (empty) empty.classList.toggle("hidden", has);
  if (grid) grid.classList.toggle("hidden", !has);

  if (!has) {
    setHtml("post-ranking", "");
    setHtml("post-podium", "");
    setHtml("post-mvp", emptyAward("MVP ainda em aberto.", "Lance as partidas para coroar o melhor da noite."));
    setHtml("post-bagre", emptyAward("O bagre ainda não foi escolhido.", "Os números da noite definem quem vai carregar a fama."));
    setHtml("post-numbers", "");
    setHtml("post-highlights", "");
    setHtml("post-recap", emptyAward("Sem recap por enquanto.", "Depois do Corujão, esta cena vira o resumo completo da edição."));
    return;
  }

  setHtml("post-ranking", rankingTable(ranking));

  const champion = played[0];
  const championPlayer = playerByName(champion.nome) || champion;
  const bagre = [...played].sort((a, b) => a.pontos - b.pontos || b.bagres - a.bagres || a.kda - b.kda)[0];
  const bagrePlayer = playerByName(bagre.nome) || bagre;
  const topKda = bestBy(played, (item) => item.kda);
  const topKdaPlayer = playerByName(topKda.nome) || topKda;
  const topMvp = bestBy(played, (item) => item.mvps);
  const topWins = bestBy(played, (item) => item.vitorias);
  const topBagres = bestBy(played, (item) => item.bagres, "bagre");

  setHtml(
    "post-podium",
    `<div class="panel-title">PÓDIO 2026<span>TOP 3</span></div>
     <div class="podium">${podiumMarkup(played.slice(0, 3))}</div>
     <div class="curiosity-list">
       <div class="curiosity">${imgTag(championPlayer, "curiosity-photo")}<div><span>MVP DA NOITE</span><strong>${escapeHtml(champion.nome)}</strong></div><em>${formatNumber(champion.pontos)}</em></div>
       <div class="curiosity">${imgTag(bagrePlayer, "curiosity-photo")}<div><span>BAGRE DA NOITE</span><strong>${escapeHtml(bagre.nome)}</strong></div><em>${formatNumber(bagre.bagres)}</em></div>
       <div class="curiosity">${imgTag(topKdaPlayer, "curiosity-photo")}<div><span>MAIOR KDA</span><strong>${escapeHtml(topKda.nome)}</strong></div><em>${formatDecimal(topKda.kda, 2)}</em></div>
     </div>
     <div class="hero-mini">
       <div><span>MAIS MVPS</span><strong>${escapeHtml(topMvp.nome)}</strong></div>
       <div><span>MAIS VITÓRIAS</span><strong>${escapeHtml(topWins.nome)}</strong></div>
       <div><span>MAIS BAGRES</span><strong>${escapeHtml(topBagres.nome)}</strong></div>
     </div>`,
  );

  setHtml(
    "post-mvp",
    awardMarkup(
      "mvp",
      championPlayer,
      `<div class="award-stat"><span>PONTOS</span><strong>${formatNumber(champion.pontos)}</strong></div>
       <div class="award-stat"><span>MVPS</span><strong>${formatNumber(champion.mvps)}</strong></div>
       <div class="award-stat"><span>KDA</span><strong>${formatDecimal(champion.kda, 2)}</strong></div>
       <div class="award-stat"><span>WINRATE</span><strong>${formatPct(champion.winrate)}</strong></div>
       <div class="award-stat"><span>JOGOS</span><strong>${formatNumber(champion.jogos)}</strong></div>`,
      `${formatNumber(champion.pontos)} pontos, ${formatNumber(champion.mvps)} MVP(s) e ${formatPct(champion.winrate)} de aproveitamento. O Corujão tem dono.`,
    ),
  );

  setHtml(
    "post-bagre",
    awardMarkup(
      "bagre",
      bagrePlayer,
      `<div class="award-stat"><span>PONTOS</span><strong>${formatNumber(bagre.pontos)}</strong></div>
       <div class="award-stat"><span>BAGRES</span><strong>${formatNumber(bagre.bagres)}</strong></div>
       <div class="award-stat"><span>KDA</span><strong>${formatDecimal(bagre.kda, 2)}</strong></div>
       <div class="award-stat"><span>WINRATE</span><strong>${formatPct(bagre.winrate)}</strong></div>
       <div class="award-stat"><span>JOGOS</span><strong>${formatNumber(bagre.jogos)}</strong></div>`,
      `A noite não foi fácil: ${formatNumber(bagre.pontos)} pontos e ${formatNumber(bagre.bagres)} bagre(s). Ano que vem tem revanche.`,
    ),
  );

  const topKills = bestBy(played, (item) => item.kills);
  const topDamage = bestBy(played, (item) => item.dano);
  const topAssists = bestBy(played, (item) => item.assists);
  const topFarm = bestBy(played, (item) => item.farm);
  const topVision = bestBy(played, (item) => item.visao);
  const topScore = bestBy(played, (item) => item.melhorScore);
  setHtml(
    "post-numbers",
    numberCard("MAIS KILLS", formatNumber(topKills.kills), playerByName(topKills.nome) || topKills) +
      numberCard("MAIS DANO", formatCompact(topDamage.dano), playerByName(topDamage.nome) || topDamage) +
      numberCard("MAIS ASSISTÊNCIAS", formatNumber(topAssists.assists), playerByName(topAssists.nome) || topAssists) +
      numberCard("MAIS FARM", formatCompact(topFarm.farm), playerByName(topFarm.nome) || topFarm) +
      numberCard("MAIS VISÃO", formatNumber(topVision.visao), playerByName(topVision.nome) || topVision) +
      numberCard("MAIOR SCORE", formatDecimal(topScore.melhorScore, 1), playerByName(topScore.nome) || topScore),
  );

  const highlightRows = matches
    .map(
      (match, index) => `<tr>
        <td class="name">${escapeHtml(match.nome || `Partida ${index + 1}`)}</td>
        <td>${escapeHtml(matchWinner(match))}</td>
        <td class="name">${escapeHtml(match.mvp)}</td>
        <td>${escapeHtml(match.bagre)}</td>
        <td>${escapeHtml(formatDate(match.data))}</td>
      </tr>`,
    )
    .join("");
  setHtml(
    "post-highlights",
    `<div class="panel-title">DESTAQUES DAS PARTIDAS<span>${matches.length} JOGOS</span></div>
     <div class="scroll-x"><table class="data-table">
       <thead><tr><th>PARTIDA</th><th>VENCEDOR</th><th>MVP</th><th>BAGRE</th><th>DATA</th></tr></thead>
       <tbody>${highlightRows}</tbody>
     </table></div>`,
  );

  setHtml(
    "post-recap",
    `<div class="panel-title">RECAP DA EDIÇÃO<span>2026</span></div>
     <div class="recap-layout">
       <div class="recap-main">
         <div class="recap-champ" data-tier="${escapeHtml(championPlayer.tier || "UNRANKED")}">
           <div class="recap-photo-wrap">
             ${imgTag(championPlayer, "recap-photo")}
             <img class="recap-emblem" src="${emblemOf(championPlayer)}" alt="">
           </div>
           <div class="recap-id">
             <span class="eyebrow">CAMPEÃO 2026</span>
             <strong>${escapeHtml(champion.nome)}</strong>
             <span class="recap-elo">${escapeHtml(eloLabel(championPlayer))}</span>
           </div>
         </div>
         <h3>${escapeHtml(champion.nome)} é o campeão do Corujão 2026.</h3>
         <p>Foram ${formatNumber(matches.length)} partidas, ${formatNumber(played.length)} jogadores e uma noite inteira de resenha. ${escapeHtml(champion.nome)} terminou no topo com ${formatNumber(champion.pontos)} pontos e ${formatNumber(champion.mvps)} MVP(s). Na outra ponta, ${escapeHtml(bagre.nome)} levou o título que ninguém quer.</p>
         <div class="recap-highlights">
           <span class="chip">${formatNumber(topKills.kills)} kills de ${escapeHtml(topKills.nome)}</span>
           <span class="chip cyan">${formatCompact(topDamage.dano)} de dano</span>
           <span class="chip">${formatCompact(topFarm.farm)} de farm</span>
           <span class="chip red">${formatNumber(bagre.bagres)} bagre(s) para ${escapeHtml(bagre.nome)}</span>
         </div>
       </div>
       <aside class="recap-side">
         <div class="recap-stat"><span>PONTOS</span><strong>${formatNumber(champion.pontos)}</strong></div>
         <div class="recap-stat"><span>MVPS</span><strong>${formatNumber(champion.mvps)}</strong></div>
         <div class="recap-stat"><span>KDA</span><strong>${formatDecimal(champion.kda, 2)}</strong></div>
         <div class="recap-stat"><span>WINRATE</span><strong>${formatPct(champion.winrate)}</strong></div>
         <div class="recap-stat wide"><span>JOGOS DISPUTADOS</span><strong>${formatNumber(champion.jogos)}</strong></div>
       </aside>
     </div>`,
  );
}

export function renderAll() {
  renderCover();
  renderOutro();
  renderRoster();
  renderInsights();
  renderDraft();
  renderDuels();
  renderPredictions();
  renderNostalgia();
  renderEvolution();
  renderFormat();
  renderPost();
  renderMedia();
}

export function renderDraftScenes() {
  renderDraft();
  renderDuels();
  renderPredictions();
}

export function rerollDraft() {
  state.teams = generateDraft(state.players);
  renderDraftScenes();
}

export { renderPost };
