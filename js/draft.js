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

function violatesSeparation(team, player) {
  const name = (player.nome || "").toLowerCase();
  if (name === "arthur") {
    return team.some((p) => (p.nome || "").toLowerCase() === "rodolfo");
  }
  if (name === "rodolfo") {
    return team.some((p) => (p.nome || "").toLowerCase() === "arthur");
  }
  return false;
}

function roleFits(team, player) {
  return (
    team.length < TEAM_SIZE &&
    !team.some((item) => item.rota === player.rota) &&
    !violatesSeparation(team, player)
  );
}

function attemptDraft(pool, capA, capB, anchor, anchorTeam) {
  const teamA = [capA];
  const teamB = [capB];
  const targetTeam = anchorTeam === "a" ? teamA : teamB;
  if (!roleFits(targetTeam, anchor)) return null;
  targetTeam.push(anchor);
  const rest = shuffled(pool.filter((player) => player !== anchor));
  for (const player of rest) {
    const options = [];
    if (roleFits(teamA, player)) options.push("a");
    if (roleFits(teamB, player)) options.push("b");
    if (!options.length) return null;
    let target;
    if (options.length === 1) {
      target = options[0];
    } else {
      const mmrA = totalMmr(teamA);
      const mmrB = totalMmr(teamB);
      const diffA = Math.abs(mmrA + (Number(player.mmr) || 0) - mmrB);
      const diffB = Math.abs(mmrA - mmrB - (Number(player.mmr) || 0));
      if (Math.random() < 0.3 || diffA === diffB) {
        target = Math.random() < 0.5 ? "a" : "b";
      } else {
        target = diffA < diffB ? "a" : "b";
      }
    }
    (target === "a" ? teamA : teamB).push(player);
  }
  if (teamA.length !== TEAM_SIZE || teamB.length !== TEAM_SIZE) return null;
  return { teamA, teamB, imbalance: Math.abs(totalMmr(teamA) - totalMmr(teamB)) };
}

function sortTeam(team) {
  return [...team].sort((a, b) => ROLES.indexOf(a.rota) - ROLES.indexOf(b.rota));
}

export function generateDraft(players) {
  const roster = players.filter((player) => !player.inativo);
  const captains = pickCaptains(roster);
  const capA = captains[0];
  const capB = captains[1];
  const pool = roster.filter((player) => !captains.includes(player));
  const anchor = [...pool].sort(byMmr)[0] || null;
  const rodolfoTeam =
    (capA.nome || "").toLowerCase() === "rodolfo"
      ? "a"
      : (capB.nome || "").toLowerCase() === "rodolfo"
        ? "b"
        : null;
  let anchorTeam = "a";
  if (rodolfoTeam === "a") {
    anchorTeam = "b";
  } else if (rodolfoTeam === "b") {
    anchorTeam = "a";
  } else {
    const weakCaptain = Number(capA.mmr) <= Number(capB.mmr) ? capA : capB;
    anchorTeam = weakCaptain === capA ? "a" : "b";
  }

  const attempts = [];
  if (anchor) {
    for (let index = 0; index < 500; index += 1) {
      const attempt = attemptDraft(pool, capA, capB, anchor, anchorTeam);
      if (attempt) attempts.push(attempt);
    }
  }

  let chosen = null;
  if (attempts.length) {
    attempts.sort((a, b) => a.imbalance - b.imbalance);
    const floor = attempts[0].imbalance;
    const candidates = [];
    const seen = new Set();
    for (const attempt of attempts) {
      if (attempt.imbalance > floor + 220) break;
      const key = attempt.teamA
        .map((player) => player.id)
        .sort()
        .join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push(attempt);
    }
    chosen = candidates[Math.floor(Math.random() * candidates.length)];
  }

  const teamA = chosen ? chosen.teamA : [capA];
  const teamB = chosen ? chosen.teamB : [capB];
  if (!chosen) {
    const rest = shuffled(pool).sort(byMmr);
    for (const player of rest) {
      const options = [];
      if (roleFits(teamA, player)) options.push("a");
      if (roleFits(teamB, player)) options.push("b");
      if (!options.length) continue;
      const target = options.length === 1 ? options[0] : teamA.length <= teamB.length ? "a" : "b";
      (target === "a" ? teamA : teamB).push(player);
    }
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
