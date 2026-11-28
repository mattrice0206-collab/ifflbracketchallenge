
import React, { useState } from "react";
import "./App.css";

const divisions = {
  Bethlehem: [
    { seed: 1, name: "Bo nix not jewish", points: 124.11 },
    { seed: 2, name: "Netanyahu's Favorite Dispe...", points: 140.33 },
    { seed: 3, name: "Cj shalom", points: 127 },
    { seed: 4, name: "1st and Frskn", points: 124.2 },
  ],
  "Tel Aviv": [
    { seed: 1, name: "Yamaka instead of a helmet", points: 180.33 },
    { seed: 2, name: "Little Saint James FC", points: 140 },
    { seed: 3, name: "Chip was promised 3k year...", points: 122 },
    { seed: 4, name: "Fourth and Netanyahu", points: 134.1 },
  ],
};

function Match({ title, teams, onWinner, winner }) {
  return (
    <div className="match">
      <div className="match-title">{title}</div>
      {teams.map((team) => (
        <button
          key={team.name}
          className={`team ${winner?.name === team.name ? "selected" : ""}`}
          onClick={() => onWinner(team)}
        >
          <span className="seed">{team.seed}</span>
          <span className="team-name">{team.name}</span>
          <span className="points">{team.points}</span>
        </button>
      ))}
      <div className="winner">
        Winner: {winner?.name || "Select a winner"}
      </div>
    </div>
  );
}

export default function App() {
  const [winners, setWinners] = useState({});
  const [champion, setChampion] = useState(null);

  function selectWinner(key, team) {
    setWinners((prev) => ({ ...prev, [key]: team }));
  }

  const divisionWinners = [
    winners["Bethlehem-1"],
    winners["Bethlehem-2"],
    winners["Tel Aviv-1"],
    winners["Tel Aviv-2"],
  ].filter(Boolean);

  const reseeded = [...divisionWinners].sort(
    (a, b) => b.points - a.points
  );

  return (
    <div className="app">
      <header>
        <h1>IFFL PLAYOFFS</h1>
        <p>THE ROAD TO THE CHAMPIONSHIP</p>
      </header>

      <section>
        <h2>DIVISION PLAYOFFS</h2>
        <div className="divisions">
          {Object.entries(divisions).map(([division, teams]) => (
            <div key={division}>
              <h3>{division.toUpperCase()}</h3>

              <Match
                title="#1 HOSTS #4"
                teams={[teams[0], teams[3]]}
                winner={winners[`${division}-1`]}
                onWinner={(team) =>
                  selectWinner(`${division}-1`, team)
                }
              />

              <Match
                title="#2 HOSTS #3"
                teams={[teams[1], teams[2]]}
                winner={winners[`${division}-2`]}
                onWinner={(team) =>
                  selectWinner(`${division}-2`, team)
                }
              />
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>RESEEDING POOL</h2>
        <p className="sub">
          Division winners ranked by fantasy points
        </p>
        <div className="pool">
          {reseeded.map((team, i) => (
            <div className="pool-row" key={team.name}>
              <strong>#{i + 1}</strong>
              <span>{team.name}</span>
              <span>{team.points} pts</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>SEMIFINALS</h2>
        {reseeded.length === 4 ? (
          <div className="divisions">
            <Match
              title="SEMIFINAL 1"
              teams={[reseeded[0], reseeded[3]]}
              winner={winners["semi-1"]}
              onWinner={(team) => selectWinner("semi-1", team)}
            />
            <Match
              title="SEMIFINAL 2"
              teams={[reseeded[1], reseeded[2]]}
              winner={winners["semi-2"]}
              onWinner={(team) => selectWinner("semi-2", team)}
            />
          </div>
        ) : (
          <p className="sub">
            Complete all four division matchups to unlock semifinals.
          </p>
        )}
      </section>

      <section>
        <h2>2-WEEK CHAMPIONSHIP</h2>
        <div className="match championship">
          <h3>IFFL CHAMPION</h3>
          <p>
            {winners["semi-1"] && winners["semi-2"]
              ? `${winners["semi-1"].name} vs ${winners["semi-2"].name}`
              : "Semifinal winners advance here"}
          </p>
          <p>Week 1 + Week 2 Combined Fantasy Points</p>
          <input
            placeholder="Champion name"
            value={champion || ""}
            onChange={(e) => setChampion(e.target.value)}
          />
        </div>
      </section>
    </div>
  );
}
