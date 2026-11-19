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

function memberPhoto(name, className) {
  const player = previousByName(name);
  if (!player) return `<img class="${className}" src="${AVATAR}" alt="">`;
  return `<img class="${className}" src="assets/fotos/2025/${player.id}.webp" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='${AVATAR}'">`;
}

function absentMark(name) {
  const current = playerByName(name);
  return current ? "" : '<em class="absent-mark">FORA DE 2026</em>';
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

function podiumMarkup(items) {
  const order = [items[1], items[0], items[2]];
  const places = ["2º", "1º", "3º"];
  return order
    .map((item, index) => {
      if (!item) return "";
      return `<div class="podium-item ${index === 1 ? "first" : ""}">
        ${memberPhoto(item.nome, "podium-photo")}
        <span class="podium-place">${places[index]}</span>
        <span class="podium-name">${escapeHtml(item.nome)}</span>
        ${absentMark(item.nome)}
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
         <h3>${escapeHtml(history.campeao)}</h3>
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
       <div><span>BAGRE</span><strong>${escapeHtml(bagre.nome)}</strong></div>
     </div>
     <p class="format-note">${escapeHtml(champion.nome)} varreu a edição. ${escapeHtml(bagre.nome)} terminou com ${formatNumber(bagre.bagres)} bagres e ${formatNumber(bagre.pontos)} pontos.</p>`,
  );

  setHtml("podium-2025", `<div class="panel-title">PÓDIO 2025<span>TOP 3</span></div><div class="podium">${podiumMarkup(history.podio)}</div>`);

  const entries = history.classificacao.map((item, index) => ({ item, pos: index + 1 }));
  const hallEntries = entries.slice(0, 5);
  const rows = hallEntries
    .map(
      ({ item, pos }) => `<tr>
        <td><span class="pos ${pos === 1 ? "gold" : pos === 2 ? "silver" : pos === 3 ? "bronze" : ""}">${pos}</span></td>
        <td class="name"><span class="table-player">${memberPhoto(item.nome, "table-photo")}${escapeHtml(item.nome)}${absentMark(item.nome)}</span></td>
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

function previousByName(name) {
  const target = String(name || "").toLowerCase();
  return (state.previous || []).find((player) => player.nome.toLowerCase() === target) || null;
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
    const old = previousByName(player.nome);
    return { player, old, delta: old ? Math.round((player.mmr - old.mmr) * 10) / 10 : null };
  });
  const returning = entries.filter((entry) => entry.old).sort((a, b) => b.delta - a.delta);
  const newcomers = entries.filter((entry) => !entry.old);
  const left = previous.filter((old) => !state.players.some((player) => player.nome.toLowerCase() === old.nome.toLowerCase()));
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
       ${left.map((player) => `<span class="chip red">SAIU · ${escapeHtml(player.nome)}</span>`).join("")}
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
    <div class="format-card">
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

function bestBy(list, metric) {
  return [...list].sort((a, b) => {
    const diff = metric(b) - metric(a);
    if (diff !== 0) return diff;
    if (a.pontos !== b.pontos) return a.pontos - b.pontos;
    if (a.kda !== b.kda) return a.kda - b.kda;
    return a.nome.localeCompare(b.nome);
  })[0];
}

function renderPost() {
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
  const topBagres = bestBy(played, (item) => item.bagres);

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
