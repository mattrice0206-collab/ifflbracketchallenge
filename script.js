
/* =====================================================
   IFFL PLAYOFF CHALLENGE - SHARED ENGINE
   ===================================================== */

const IFFL = (() => {
  const STORAGE_KEY = "iffL_bracket_challenge_v2";

  const DEFAULT_TEAMS = {
    Bethlehem: [
      { seed: 1, name: "Bethlehem #1" },
      { seed: 2, name: "Bethlehem #2" },
      { seed: 3, name: "Bethlehem #3" },
      { seed: 4, name: "Bethlehem #4" }
    ],
    "Tel Aviv": [
      { seed: 1, name: "Tel Aviv #1" },
      { seed: 2, name: "Tel Aviv #2" },
      { seed: 3, name: "Tel Aviv #3" },
      { seed: 4, name: "Tel Aviv #4" }
    ]
  };

  const DEFAULT_DATA = {
    teams: DEFAULT_TEAMS,
    participants: {},
    actual: {
      round1: {},
      semifinal: {},
      championship: {}
    },
    settings: {
      homeBonus: 3,
      scoring: {
        divisionWinner: 20,
        scorePredictions: 30,
        reseeding: 15,
        semifinals: 15,
        champion: 20
      }
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return clone(DEFAULT_DATA);

      const data = JSON.parse(stored);

      return {
        ...clone(DEFAULT_DATA),
        ...data,
        teams: data.teams || clone(DEFAULT_TEAMS),
        participants: data.participants || {},
        actual: {
          ...clone(DEFAULT_DATA.actual),
          ...(data.actual || {})
        },
        settings: {
          ...clone(DEFAULT_DATA.settings),
          ...(data.settings || {})
        }
      };
    } catch (e) {
      console.error("IFFL storage error:", e);
      return clone(DEFAULT_DATA);
    }
  }

  let data = load();

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function getData() {
    return clone(data);
  }

  function resetAll() {
    data = clone(DEFAULT_DATA);
    save();
  }

  /* ---------------------------------------------
     TEAM MANAGEMENT
  --------------------------------------------- */

  function getTeams() {
    return clone(data.teams);
  }

  function setTeams(teams) {
    data.teams = clone(teams);
    save();
  }

  function getTeam(division, seed) {
    return data.teams[division].find(t => t.seed === seed);
  }

  /* ---------------------------------------------
     PARTICIPANTS
  --------------------------------------------- */

  function getParticipant(name) {
    return data.participants[name] || null;
  }

  function getParticipants() {
    return Object.keys(data.participants);
  }

  function createParticipant(name) {
    name = String(name || "").trim();

    if (!name) throw new Error("Participant name is required.");

    if (!data.participants[name]) {
      data.participants[name] = {
        round1: {},
        semifinal: {},
        championship: {},
        updated: new Date().toISOString()
      };
      save();
    }

    return data.participants[name];
  }

  function saveParticipant(name, picks) {
    name = String(name || "").trim();

    if (!name) throw new Error("Participant name is required.");

    data.participants[name] = {
      ...data.participants[name],
      ...clone(picks),
      updated: new Date().toISOString()
    };

    save();
  }

  function deleteParticipant(name) {
    delete data.participants[name];
    save();
  }

  /* ---------------------------------------------
     SCORE HELPERS
  --------------------------------------------- */

  function getBonus() {
    return Number(data.settings.homeBonus ?? 3);
  }

  function adjustedScore(raw, bonus = 0) {
    if (raw === "" || raw === null || raw === undefined) return null;

    const value = Number(raw);
    if (!Number.isFinite(value)) return null;

    return value + bonus;
  }

  function determineWinner(team1, score1, team2, score2) {
    if (score1 === null || score2 === null) return null;
    if (score1 === score2) return null;

    return score1 > score2 ? team1 : team2;
  }

  function isComplete(score1, score2) {
    return score1 !== null && score2 !== null;
  }

  /* ---------------------------------------------
     ROUND 1

     #1 vs #4
     #2 vs #3

     Higher seed receives +3.
  --------------------------------------------- */

  function getRound1Matchups() {
    const matchups = [];

    for (const division of Object.keys(data.teams)) {
      const teams = data.teams[division];

      matchups.push({
        id: division + "_14",
        division,
        team1: teams.find(t => t.seed === 1),
        team2: teams.find(t => t.seed === 4)
      });

      matchups.push({
        id: division + "_23",
        division,
        team1: teams.find(t => t.seed === 2),
        team2: teams.find(t => t.seed === 3)
      });
    }

    return matchups;
  }

  function calculateRound1(picks = {}) {
    return getRound1Matchups().map(match => {
      const p = picks[match.id] || {};

      const raw1 = p.score1 === "" || p.score1 === undefined
        ? null : Number(p.score1);

      const raw2 = p.score2 === "" || p.score2 === undefined
        ? null : Number(p.score2);

      const home1 = match.team1.seed < match.team2.seed;
      const bonus1 = home1 ? getBonus() : 0;
      const bonus2 = home1 ? 0 : getBonus();

      const adjusted1 = raw1 === null ? null : raw1 + bonus1;
      const adjusted2 = raw2 === null ? null : raw2 + bonus2;

      const winner = determineWinner(
        match.team1,
        adjusted1,
        match.team2,
        adjusted2
      );

      return {
        ...match,
        raw1,
        raw2,
        bonus1,
        bonus2,
        adjusted1,
        adjusted2,
        winner,
        complete: isComplete(adjusted1, adjusted2)
      };
    });
  }

  /* ---------------------------------------------
     RESEEDING

     Priority teams:
     Original division #1 or #2 seeds.

     Priority winners are ranked by raw Round 1
     score, with +3 home bonus excluded.

     If fewer than two priority winners exist,
     remaining winners fill the priority slots
     based on raw Round 1 score.

     Remaining winners become seeds #3 and #4.
  --------------------------------------------- */

  function calculateReseeding(round1Results) {
    const winners = round1Results.filter(m => m.winner);

    if (winners.length !== 4) {
      return {
        complete: false,
        seeds: [],
        winners
      };
    }

    const winningTeams = winners.map(match => {
      const team = match.winner;
      const winnerScore = match.team1.seed === team.seed
        ? match.raw1
        : match.raw2;

      return {
        team,
        division: match.division,
        rawRound1: winnerScore,
        originalSeed: team.seed,
        priority: team.seed <= 2
      };
    });

    const priority = winningTeams
      .filter(t => t.priority)
      .sort((a, b) => b.rawRound1 - a.rawRound1);

    const nonPriority = winningTeams
      .filter(t => !t.priority)
      .sort((a, b) => b.rawRound1 - a.rawRound1);

    // If fewer than two priority teams won,
    // supplement the priority pool with highest
    // raw-scoring remaining winners.
    while (priority.length < 2 && nonPriority.length) {
      priority.push(nonPriority.shift());
    }

    priority.sort((a, b) => b.rawRound1 - a.rawRound1);

    const remaining = winningTeams
      .filter(t => !priority.some(p =>
        p.team.division === t.team.division &&
        p.team.seed === t.team.seed
      ))
      .sort((a, b) => b.rawRound1 - a.rawRound1);

    const seeds = [
      { overallSeed: 1, ...priority[0] },
      { overallSeed: 2, ...priority[1] },
      { overallSeed: 3, ...remaining[0] },
      { overallSeed: 4, ...remaining[1] }
    ];

    return {
      complete: true,
      seeds,
      winners: winningTeams
    };
  }

  /* ---------------------------------------------
     SEMIFINALS

     Overall #1 vs #4
     Overall #2 vs #3

     Higher overall seed receives +3.
  --------------------------------------------- */

  function getSemifinalMatchups(reseed) {
    if (!reseed || !reseed.complete) return [];

    const seeds = reseed.seeds;

    return [
      {
        id: "SF1",
        team1: seeds.find(s => s.overallSeed === 1),
        team2: seeds.find(s => s.overallSeed === 4)
      },
      {
        id: "SF2",
        team1: seeds.find(s => s.overallSeed === 2),
        team2: seeds.find(s => s.overallSeed === 3)
      }
    ];
  }

  function calculateSemifinals(matchups, picks = {}) {
    return matchups.map(match => {
      const p = picks[match.id] || {};

      const raw1 = p.score1 === "" || p.score1 === undefined
        ? null : Number(p.score1);

      const raw2 = p.score2 === "" || p.score2 === undefined
        ? null : Number(p.score2);

      const bonus1 = getBonus();
      const bonus2 = 0;

      const adjusted1 = raw1 === null ? null : raw1 + bonus1;
      const adjusted2 = raw2 === null ? null : raw2 + bonus2;

      const winner = determineWinner(
        match.team1,
        adjusted1,
        match.team2,
        adjusted2
      );

      return {
        ...match,
        raw1,
        raw2,
        bonus1,
        bonus2,
        adjusted1,
        adjusted2,
        winner,
        complete: isComplete(adjusted1, adjusted2)
      };
    });
  }

  /* ---------------------------------------------
     CHAMPIONSHIP

     Two weeks of scores.

     +3 home bonus is not applied in the final.
     The finalists' combined adjusted totals
     determine the champion.
  --------------------------------------------- */

  function calculateChampionship(finalists, picks = {}) {
    if (!finalists || finalists.length !== 2) return null;

    const teams = finalists.map(team => {
      const p = picks[team.team.name + "_" + team.team.division + "_" + team.team.seed] || {};

      const week1 = p.week1 === "" || p.week1 === undefined
        ? null : Number(p.week1);

      const week2 = p.week2 === "" || p.week2 === undefined
        ? null : Number(p.week2);

      const total = week1 === null || week2 === null
        ? null : week1 + week2;

      return {
        ...team,
        week1,
        week2,
        total,
        complete: week1 !== null && week2 !== null
      };
    });

    let winner = null;

    if (teams.every(t => t.complete) && teams[0].total !== teams[1].total) {
      winner = teams[0].total > teams[1].total ? teams[0] : teams[1];
    }

    return {
      teams,
      complete: teams.every(t => t.complete),
      winner
    };
  }

  /* ---------------------------------------------
     COMPLETE PREDICTED BRACKET
  --------------------------------------------- */

  function calculateBracket(participant) {
    if (!participant) {
      participant = {
        round1: {},
        semifinal: {},
        championship: {}
      };
    }

    const round1 = calculateRound1(participant.round1 || {});
    const reseed = calculateReseeding(round1);
    const semifinalMatchups = getSemifinalMatchups(reseed);
    const semifinals = calculateSemifinals(
      semifinalMatchups,
      participant.semifinal || {}
    );

    const finalists = semifinals
      .filter(m => m.winner)
      .map(m => {
        const seed = reseed.seeds.find(s =>
          s.team.division === m.winner.division &&
          s.team.seed === m.winner.seed
        );

        return seed || null;
      });

    const championship = finalists.length === 2
      ? calculateChampionship(finalists, participant.championship || {})
      : null;

    return {
      round1,
      reseed,
      semifinalMatchups,
      semifinals,
      finalists,
      championship
    };
  }

  /* ---------------------------------------------
     ACTUAL RESULTS STORAGE
  --------------------------------------------- */

  function getActual() {
    return clone(data.actual);
  }

  function saveActual(actual) {
    data.actual = {
      ...data.actual,
      ...clone(actual)
    };
    save();
  }

  /* ---------------------------------------------
     SETTINGS
  --------------------------------------------- */

  function getSettings() {
    return clone(data.settings);
  }

  function saveSettings(settings) {
    data.settings = {
      ...data.settings,
      ...clone(settings)
    };
    save();
  }

  /* ---------------------------------------------
     CONTEST SCORING

     Scoring weights are currently provisional.

     This engine supports score calculation once
     actual results and participant picks are
     populated in the appropriate structures.
  --------------------------------------------- */

  function scorePrediction(guess, actual, maxPoints) {
    if (
      guess === null ||
      guess === undefined ||
      actual === null ||
      actual === undefined ||
      actual === 0
    ) {
      return 0;
    }

    const error = Math.abs(Number(guess) - Number(actual));
    const accuracy = Math.max(0, 1 - error / Math.abs(actual));

    return accuracy * maxPoints;
  }

  function getScoringWeights() {
    return clone(data.settings.scoring);
  }

  /* ---------------------------------------------
     UTILITIES
  --------------------------------------------- */

  function exportData() {
    return JSON.stringify(data, null, 2);
  }

  function importData(json) {
    const imported = JSON.parse(json);
    data = {
      ...clone(DEFAULT_DATA),
      ...imported
    };
    save();
  }

  return {
    getData,
    save,
    resetAll,

    getTeams,
    setTeams,
    getTeam,

    getParticipant,
    getParticipants,
    createParticipant,
    saveParticipant,
    deleteParticipant,

    getBonus,
    adjustedScore,
    determineWinner,

    getRound1Matchups,
    calculateRound1,
    calculateReseeding,

    getSemifinalMatchups,
    calculateSemifinals,

    calculateChampionship,
    calculateBracket,

    getActual,
    saveActual,

    getSettings,
    saveSettings,
    getScoringWeights,
    scorePrediction,

    exportData,
    importData
  };
})();

/* Make the engine accessible to all site pages. */
window.IFFL = IFFL;
