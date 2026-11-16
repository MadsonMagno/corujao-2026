import { ROLES } from "./store.js";

const TEAM_SIZE = 5;

export function winProbability(mmrA, mmrB) {
  const diff = Number(mmrA) - Number(mmrB);
  return 1 / (1 + Math.pow(10, -diff / 2000));
}

function byMmr(a, b) {
  return (Number(b.mmr) || 0) - (Number(a.mmr) || 0);
}

function shuffled(list) {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function pickCaptains(players) {
  const captains = players.filter((player) => player.capitao).sort(byMmr);
  const chosen = captains.slice(0, 2);
  if (chosen.length < 2) {
    const rest = players.filter((player) => !chosen.includes(player)).sort(byMmr);
    for (const player of rest) {
      if (chosen.length >= 2) break;
      chosen.push(player);
    }
  }
  return chosen;
}

function totalMmr(team) {
  return team.reduce((sum, player) => sum + (Number(player.mmr) || 0), 0);
}

function chooseTeam(teamA, teamB, player) {
  const options = [];
  if (teamA.length < TEAM_SIZE) options.push("a");
  if (teamB.length < TEAM_SIZE) options.push("b");
  if (!options.length) return null;
  if (options.length === 1) return options[0];
  const roleA = teamA.filter((item) => item.rota === player.rota).length;
  const roleB = teamB.filter((item) => item.rota === player.rota).length;
  if (roleA !== roleB) return roleA < roleB ? "a" : "b";
  if (teamA.length !== teamB.length) return teamA.length < teamB.length ? "a" : "b";
  const mmrA = totalMmr(teamA);
  const mmrB = totalMmr(teamB);
  if (Math.abs(mmrA - mmrB) < 1) return Math.random() < 0.5 ? "a" : "b";
  return mmrA <= mmrB ? "a" : "b";
}

function sortTeam(team) {
  return [...team].sort((a, b) => ROLES.indexOf(a.rota) - ROLES.indexOf(b.rota));
}

export function generateDraft(players) {
  const roster = players.filter((player) => !player.inativo);
  const captains = pickCaptains(roster);
  const teamA = [];
  const teamB = [];
  const pool = roster.filter((player) => !captains.includes(player));

  if (captains[0]) teamA.push(captains[0]);
  if (captains[1]) teamB.push(captains[1]);

  const roles = [...ROLES];
  for (const role of roles) {
    const candidates = shuffled(pool.filter((player) => player.rota === role)).sort(byMmr);
    for (const player of candidates) {
      if (teamA.includes(player) || teamB.includes(player)) continue;
      const target = chooseTeam(teamA, teamB, player);
      if (target === "a") teamA.push(player);
      if (target === "b") teamB.push(player);
    }
  }

  const remaining = shuffled(roster.filter((player) => !teamA.includes(player) && !teamB.includes(player))).sort(byMmr);
  for (const player of remaining) {
    const target = chooseTeam(teamA, teamB, player);
    if (target === "a") teamA.push(player);
    if (target === "b") teamB.push(player);
  }

  const swap = Math.random() < 0.5;
  const sideA = swap ? teamB : teamA;
  const sideB = swap ? teamA : teamB;
  const mmrA = totalMmr(sideA);
  const mmrB = totalMmr(sideB);
  const probA = winProbability(mmrA, mmrB);

  return {
    teamA: { side: "a", nome: "Time Azul", jogadores: sortTeam(sideA), mmr: mmrA, prob: probA },
    teamB: { side: "b", nome: "Time Vermelho", jogadores: sortTeam(sideB), mmr: mmrB, prob: 1 - probA },
    mediaA: sideA.length ? mmrA / sideA.length : 0,
    mediaB: sideB.length ? mmrB / sideB.length : 0,
  };
}

export function buildDuels(teams) {
  const teamA = teams.teamA.jogadores;
  const teamB = teams.teamB.jogadores;
  const usedB = new Set();
  const duels = [];
  for (const role of ROLES) {
    const left = teamA.filter((player) => player.rota === role);
    for (const player of left) {
      const opponents = teamB.filter((item) => item.rota === role && !usedB.has(item.nome));
      const opponent = opponents.sort(byMmr)[0] || teamB.find((item) => !usedB.has(item.nome));
      if (opponent) usedB.add(opponent.nome);
      duels.push({ rota: role, a: player, b: opponent || null });
    }
  }
  const missing = teamB.filter((player) => !usedB.has(player.nome));
  for (const player of missing) {
    const free = teamA.filter((item) => !duels.some((duel) => duel.a === item));
    const opponent = free[0];
    if (!opponent) break;
    duels.push({ rota: player.rota, a: opponent, b: player });
  }
  return duels;
}
