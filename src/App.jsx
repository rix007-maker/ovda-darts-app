import React, { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'ovda_darts_app_v1';
const MAX_PLAYERS = 50;

const starterState = {
  settings: {
    clubName: 'Ogmore Valley Darts Academy',
    webhookUrl: '',
    readUrl: '',
    autoSync: false,
    syncIntervalSec: 15,
  },
  players: [],
  matches: [],
  syncLog: [],
};

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return starterState;
    return { ...starterState, ...JSON.parse(raw) };
  } catch {
    return starterState;
  }
}

function numberOrZero(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function average(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function computePlayerStats(playerId, matches) {
  const rows = matches.filter((m) => m.playerIds.includes(playerId));
  let totalDarts = 0;
  let totalScored = 0;
  let wins = 0;
  let legsWon = 0;
  let matchesPlayed = rows.length;
  let hundredPlus = 0;
  let oneFortyPlus = 0;
  let oneEighty = 0;
  let checkouts = 0;
  let bestCheckout = 0;

  rows.forEach((match) => {
    const ps = match.perPlayer?.[playerId];
    if (!ps) return;
    totalDarts += numberOrZero(ps.totalDarts);
    totalScored += numberOrZero(ps.totalScored);
    wins += ps.won ? 1 : 0;
    legsWon += numberOrZero(ps.legsWon);
    hundredPlus += numberOrZero(ps.hundredPlus);
    oneFortyPlus += numberOrZero(ps.oneFortyPlus);
    oneEighty += numberOrZero(ps.oneEighty);
    checkouts += numberOrZero(ps.checkouts);
    bestCheckout = Math.max(bestCheckout, numberOrZero(ps.bestCheckout));
  });

  const avgPerDart = totalDarts ? totalScored / totalDarts : 0;
  const avgPerThree = avgPerDart * 3;

  return {
    matchesPlayed,
    wins,
    legsWon,
    totalDarts,
    totalScored,
    avgPerThree,
    hundredPlus,
    oneFortyPlus,
    oneEighty,
    checkouts,
    bestCheckout,
    winRate: matchesPlayed ? (wins / matchesPlayed) * 100 : 0,
  };
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function TabButton({ active, onClick, children }) {
  return <button className={`tab-btn ${active ? 'active' : ''}`} onClick={onClick}>{children}</button>;
}

function Card({ title, children, right }) {
  return (
    <div className="card">
      {(title || right) && (
        <div className="card-header">
          <h3>{title}</h3>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="stat-box">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

function Dashboard({ state }) {
  const leaderboard = useMemo(() => {
    return state.players.map((p) => ({ ...p, stats: computePlayerStats(p.id, state.matches) }))
      .sort((a, b) => b.stats.avgPerThree - a.stats.avgPerThree);
  }, [state.players, state.matches]);

  const clubStats = useMemo(() => {
    const avgs = leaderboard.map((x) => x.stats.avgPerThree).filter(Boolean);
    return {
      players: state.players.length,
      matches: state.matches.length,
      clubAvg: average(avgs).toFixed(2),
      oneEighties: leaderboard.reduce((s, p) => s + p.stats.oneEighty, 0),
    };
  }, [leaderboard, state.players.length, state.matches.length]);

  return (
    <div className="stack">
      <div className="grid stats-grid">
        <StatBox label="Registered players" value={clubStats.players} />
        <StatBox label="Matches saved" value={clubStats.matches} />
        <StatBox label="Club avg (3 darts)" value={clubStats.clubAvg} />
        <StatBox label="180s hit" value={clubStats.oneEighties} />
      </div>
      <Card title="Player statistics">
        <div className="stack">
          {leaderboard.length === 0 && <div className="muted">Add players and save matches to see stats.</div>}
          {leaderboard.map((p, index) => (
            <div key={p.id} className="list-item">
              <div>
                <div className="item-title">#{index + 1} {p.name}</div>
                <div className="muted small">{p.nickname || 'No nickname'}</div>
              </div>
              <div className="mini-grid">
                <StatBox label="Avg" value={p.stats.avgPerThree.toFixed(2)} />
                <StatBox label="Wins" value={p.stats.wins} />
                <StatBox label="180s" value={p.stats.oneEighty} />
                <StatBox label="100+" value={p.stats.hundredPlus} />
                <StatBox label="Checkouts" value={p.stats.checkouts} />
                <StatBox label="Best CO" value={p.stats.bestCheckout} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function PlayerManager({ state, setState }) {
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');

  const addPlayer = () => {
    if (!name.trim() || state.players.length >= MAX_PLAYERS) return;
    setState({
      ...state,
      players: [...state.players, { id: uid('player'), name: name.trim(), nickname: nickname.trim(), createdAt: new Date().toISOString() }],
    });
    setName('');
    setNickname('');
  };

  const removePlayer = (id) => setState({ ...state, players: state.players.filter((p) => p.id !== id) });

  return (
    <div className="grid two-col">
      <Card title="Register players">
        <div className="stack">
          <label className="field"><span>Player name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cerys Jones" /></label>
          <label className="field"><span>Nickname</span><input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Optional" /></label>
          <button className="primary-btn" onClick={addPlayer}>Add player</button>
          <div className="muted">{state.players.length} / {MAX_PLAYERS} registered</div>
        </div>
      </Card>
      <Card title="Player list">
        <div className="stack scroll-area">
          {state.players.length === 0 && <div className="muted">No players registered yet.</div>}
          {state.players.map((p) => (
            <div key={p.id} className="list-item compact">
              <div>
                <div className="item-title">{p.name}</div>
                <div className="muted small">{p.nickname || 'No nickname'}</div>
              </div>
              <button className="danger-btn" onClick={() => removePlayer(p.id)}>Remove</button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function X01Scorer({ players, onSave }) {
  const [startingScore, setStartingScore] = useState(501);
  const [bestOf, setBestOf] = useState(5);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [scores, setScores] = useState({});
  const [legsWon, setLegsWon] = useState({});
  const [history, setHistory] = useState([]);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [turnValue, setTurnValue] = useState('');
  const [turnDarts, setTurnDarts] = useState(3);

  const start = () => {
    const scoreObj = {};
    const legsObj = {};
    selectedPlayers.forEach((id) => {
      scoreObj[id] = numberOrZero(startingScore);
      legsObj[id] = 0;
    });
    setScores(scoreObj);
    setLegsWon(legsObj);
    setHistory([]);
    setCurrentPlayer(0);
  };

  const togglePlayer = (id) => {
    setSelectedPlayers((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 4));
  };

  const recordTurn = () => {
    if (!selectedPlayers.length) return;
    const playerId = selectedPlayers[currentPlayer];
    const value = numberOrZero(turnValue);
    const darts = Math.max(1, numberOrZero(turnDarts));
    const current = scores[playerId] ?? numberOrZero(startingScore);
    const nextScore = current - value;
    const bust = nextScore < 0 || nextScore === 1;
    const updatedScores = { ...scores };
    const updatedLegs = { ...legsWon };
    let checkout = false;

    if (!bust) {
      updatedScores[playerId] = nextScore;
      if (nextScore === 0) {
        checkout = true;
        updatedLegs[playerId] = (updatedLegs[playerId] || 0) + 1;
        selectedPlayers.forEach((id) => { updatedScores[id] = numberOrZero(startingScore); });
      }
    }

    const entry = {
      playerId, value, darts, bust, checkout,
      scoreBefore: current,
      scoreAfter: bust ? current : updatedScores[playerId],
      timestamp: new Date().toISOString(),
    };

    setScores(updatedScores);
    setLegsWon(updatedLegs);
    setHistory((prev) => [...prev, entry]);
    setTurnValue('');
    setTurnDarts(3);
    setCurrentPlayer((prev) => (prev + 1) % selectedPlayers.length);
  };

  const saveMatch = () => {
    if (!history.length) return;
    const winnerId = Object.entries(legsWon).sort((a, b) => b[1] - a[1])[0]?.[0];
    const perPlayer = {};

    selectedPlayers.forEach((id) => {
      const turns = history.filter((h) => h.playerId === id);
      const totalScored = turns.filter((t) => !t.bust).reduce((sum, t) => sum + t.value, 0);
      const totalDarts = turns.reduce((sum, t) => sum + t.darts, 0);
      perPlayer[id] = {
        totalScored,
        totalDarts,
        legsWon: legsWon[id] || 0,
        won: id === winnerId,
        hundredPlus: turns.filter((t) => t.value >= 100).length,
        oneFortyPlus: turns.filter((t) => t.value >= 140).length,
        oneEighty: turns.filter((t) => t.value === 180).length,
        checkouts: turns.filter((t) => t.checkout).length,
        bestCheckout: Math.max(0, ...turns.filter((t) => t.checkout).map((t) => t.value)),
      };
    });

    onSave({
      id: uid('match'), type: 'X01', title: `${startingScore} X01`, createdAt: new Date().toISOString(),
      playerIds: selectedPlayers, payload: { startingScore, bestOf, history }, perPlayer,
    });
  };

  return (
    <Card title="X01 scorer">
      <div className="stack">
        <div className="grid form-grid">
          <label className="field"><span>Starting score</span><select value={startingScore} onChange={(e) => setStartingScore(Number(e.target.value))}>{[301,401,501,701].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label className="field"><span>Best of legs</span><select value={bestOf} onChange={(e) => setBestOf(Number(e.target.value))}>{[3,5,7,9].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        <div className="player-picker">
          {players.map((p) => (
            <button key={p.id} className={`chip ${selectedPlayers.includes(p.id) ? 'chip-active' : ''}`} onClick={() => togglePlayer(p.id)}>{p.name}</button>
          ))}
        </div>
        <div className="btn-row">
          <button className="primary-btn" onClick={start}>Start / reset match</button>
          <button className="secondary-btn" onClick={saveMatch}>Save match stats</button>
        </div>
        <div className="grid player-score-grid">
          {selectedPlayers.map((id, index) => {
            const player = players.find((p) => p.id === id);
            return (
              <div key={id} className={`score-card ${currentPlayer === index ? 'score-card-active' : ''}`}>
                <div className="item-title">{player?.name}</div>
                <div className="big-number">{scores[id] ?? startingScore}</div>
                <div className="muted small">Legs: {legsWon[id] || 0}</div>
              </div>
            );
          })}
        </div>
        <div className="grid form-grid">
          <label className="field"><span>Turn score</span><input inputMode="numeric" value={turnValue} onChange={(e) => setTurnValue(e.target.value)} placeholder="e.g. 100" /></label>
          <label className="field"><span>Darts used</span><select value={turnDarts} onChange={(e) => setTurnDarts(Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        <button className="primary-btn" onClick={recordTurn}>Record turn</button>
        <div className="stack scroll-area small-scroll">
          {history.slice().reverse().map((h, i) => {
            const player = players.find((p) => p.id === h.playerId);
            return <div key={i} className="list-item compact"><span>{player?.name}</span><span>{h.bust ? 'Bust' : h.value} / {h.darts} darts{h.checkout ? ' • Checkout' : ''}</span></div>;
          })}
        </div>
      </div>
    </Card>
  );
}

function CricketScorer({ players, onSave }) {
  const marksTemplate = { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 };
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [marks, setMarks] = useState({});
  const [score, setScore] = useState({});
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [numberHit, setNumberHit] = useState(20);
  const [countHit, setCountHit] = useState(1);
  const [history, setHistory] = useState([]);

  const togglePlayer = (id) => setSelectedPlayers((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 4));

  const start = () => {
    const nextMarks = {};
    const nextScore = {};
    selectedPlayers.forEach((id) => {
      nextMarks[id] = { ...marksTemplate };
      nextScore[id] = 0;
    });
    setMarks(nextMarks);
    setScore(nextScore);
    setHistory([]);
    setCurrentPlayer(0);
  };

  const record = () => {
    if (!selectedPlayers.length) return;
    const id = selectedPlayers[currentPlayer];
    const playerMarks = { ...(marks[id] || marksTemplate) };
    const before = playerMarks[numberHit] || 0;
    const after = before + countHit;
    playerMarks[numberHit] = Math.min(3, after);
    const overflow = Math.max(0, after - 3);
    const everyoneClosed = selectedPlayers.every((pid) => (marks[pid]?.[numberHit] || 0) >= 3 || pid === id);
    const scoreGain = overflow && !everyoneClosed ? overflow * numberHit : 0;
    setMarks((prev) => ({ ...prev, [id]: playerMarks }));
    setScore((prev) => ({ ...prev, [id]: (prev[id] || 0) + scoreGain }));
    setHistory((prev) => [...prev, { playerId: id, target: numberHit, count: countHit, scoreGain, timestamp: new Date().toISOString() }]);
    setCurrentPlayer((prev) => (prev + 1) % selectedPlayers.length);
  };

  const save = () => {
    const winnerId = Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0];
    const perPlayer = {};
    selectedPlayers.forEach((id) => {
      perPlayer[id] = {
        totalScored: score[id] || 0,
        totalDarts: history.filter((h) => h.playerId === id).reduce((s, h) => s + h.count, 0),
        legsWon: 0,
        won: id === winnerId,
        hundredPlus: 0,
        oneFortyPlus: 0,
        oneEighty: 0,
        checkouts: 0,
        bestCheckout: 0,
      };
    });
    onSave({ id: uid('match'), type: 'Cricket', title: 'Cricket', createdAt: new Date().toISOString(), playerIds: selectedPlayers, payload: { history, marks, score }, perPlayer });
  };

  return (
    <Card title="Cricket scorer">
      <div className="stack">
        <div className="player-picker">
          {players.map((p) => <button key={p.id} className={`chip ${selectedPlayers.includes(p.id) ? 'chip-active' : ''}`} onClick={() => togglePlayer(p.id)}>{p.name}</button>)}
        </div>
        <div className="grid form-grid three-up">
          <label className="field"><span>Number hit</span><select value={numberHit} onChange={(e) => setNumberHit(Number(e.target.value))}>{[15,16,17,18,19,20,25].map((n) => <option key={n} value={n}>{n === 25 ? 'Bull' : n}</option>)}</select></label>
          <label className="field"><span>Marks</span><select value={countHit} onChange={(e) => setCountHit(Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <div className="btn-col">
            <button className="primary-btn" onClick={start}>Start / reset</button>
            <button className="secondary-btn" onClick={record}>Record hit</button>
          </div>
        </div>
        <div className="grid player-score-grid">
          {selectedPlayers.map((id, index) => {
            const p = players.find((x) => x.id === id);
            return (
              <div key={id} className={`score-card ${currentPlayer === index ? 'score-card-active' : ''}`}>
                <div className="item-title">{p?.name}</div>
                <div className="big-number">{score[id] || 0}</div>
                <div className="muted small">20:{marks[id]?.[20] || 0} 19:{marks[id]?.[19] || 0} 18:{marks[id]?.[18] || 0}</div>
                <div className="muted small">17:{marks[id]?.[17] || 0} 16:{marks[id]?.[16] || 0} 15:{marks[id]?.[15] || 0} Bull:{marks[id]?.[25] || 0}</div>
              </div>
            );
          })}
        </div>
        <button className="primary-btn" onClick={save}>Save cricket stats</button>
      </div>
    </Card>
  );
}

function KillerScorer({ players, onSave }) {
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [lives, setLives] = useState({});
  const [targetPlayer, setTargetPlayer] = useState('');
  const [hits, setHits] = useState(1);
  const [history, setHistory] = useState([]);

  const togglePlayer = (id) => setSelectedPlayers((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 8));

  const start = () => {
    const nextLives = {};
    selectedPlayers.forEach((id) => { nextLives[id] = 3; });
    setLives(nextLives);
    setHistory([]);
    setTargetPlayer('');
  };

  const record = () => {
    if (!targetPlayer) return;
    setLives((prev) => ({ ...prev, [targetPlayer]: Math.max(0, (prev[targetPlayer] || 0) - hits) }));
    setHistory((prev) => [...prev, { targetPlayer, hits, timestamp: new Date().toISOString() }]);
  };

  const save = () => {
    const winnerId = Object.entries(lives).sort((a, b) => b[1] - a[1])[0]?.[0];
    const perPlayer = {};
    selectedPlayers.forEach((id) => {
      const hitsTaken = history.filter((h) => h.targetPlayer === id).reduce((s, h) => s + h.hits, 0);
      perPlayer[id] = {
        totalScored: Math.max(0, 3 - (lives[id] || 0)),
        totalDarts: hitsTaken,
        legsWon: 0,
        won: id === winnerId,
        hundredPlus: 0,
        oneFortyPlus: 0,
        oneEighty: 0,
        checkouts: 0,
        bestCheckout: 0,
      };
    });
    onSave({ id: uid('match'), type: 'Killer', title: 'Killer', createdAt: new Date().toISOString(), playerIds: selectedPlayers, payload: { history, lives }, perPlayer });
  };

  return (
    <Card title="Killer scorer">
      <div className="stack">
        <div className="player-picker">
          {players.map((p) => <button key={p.id} className={`chip ${selectedPlayers.includes(p.id) ? 'chip-active' : ''}`} onClick={() => togglePlayer(p.id)}>{p.name}</button>)}
        </div>
        <div className="grid form-grid three-up">
          <div className="btn-col"><button className="primary-btn" onClick={start}>Start / reset</button></div>
          <label className="field"><span>Player hit</span><select value={targetPlayer} onChange={(e) => setTargetPlayer(e.target.value)}><option value="">Select player</option>{selectedPlayers.map((id) => { const p = players.find((x) => x.id === id); return <option key={id} value={id}>{p?.name}</option>; })}</select></label>
          <label className="field"><span>Hits</span><select value={hits} onChange={(e) => setHits(Number(e.target.value))}>{[1,2,3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        <button className="secondary-btn" onClick={record}>Record hit</button>
        <div className="grid player-score-grid">
          {selectedPlayers.map((id) => {
            const p = players.find((x) => x.id === id);
            return <div key={id} className="score-card"><div className="item-title">{p?.name}</div><div className="big-number">{lives[id] ?? 3}</div><div className="muted small">Lives left</div></div>;
          })}
        </div>
        <button className="primary-btn" onClick={save}>Save killer stats</button>
      </div>
    </Card>
  );
}

function Games({ state, setState }) {
  const [tab, setTab] = useState('x01');
  const onSave = (match) => setState({ ...state, matches: [match, ...state.matches] });

  return (
    <div className="stack">
      <div className="tab-row compact-tabs">
        <TabButton active={tab === 'x01'} onClick={() => setTab('x01')}>X01</TabButton>
        <TabButton active={tab === 'cricket'} onClick={() => setTab('cricket')}>Cricket</TabButton>
        <TabButton active={tab === 'killer'} onClick={() => setTab('killer')}>Killer</TabButton>
      </div>
      {tab === 'x01' && <X01Scorer players={state.players} onSave={onSave} />}
      {tab === 'cricket' && <CricketScorer players={state.players} onSave={onSave} />}
      {tab === 'killer' && <KillerScorer players={state.players} onSave={onSave} />}
    </div>
  );
}

function SyncPanel({ state, setState }) {
  const [syncing, setSyncing] = useState(false);
  const [pulling, setPulling] = useState(false);

  const updateSettings = (patch) => setState({ ...state, settings: { ...state.settings, ...patch } });

  const log = (message) => {
    setState((prev) => ({
      ...prev,
      syncLog: [{ id: uid('log'), message, createdAt: new Date().toISOString() }, ...prev.syncLog].slice(0, 30),
    }));
  };

  const pushToSheet = async () => {
    if (!state.settings.webhookUrl) return;
    setSyncing(true);
    try {
      const response = await fetch(state.settings.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'OVDA Tablet App', exportedAt: new Date().toISOString(), players: state.players, matches: state.matches }),
      });
      if (!response.ok) throw new Error('Push failed');
      log('Spreadsheet push successful');
    } catch {
      log('Spreadsheet push failed');
    } finally {
      setSyncing(false);
    }
  };

  const pullSharedState = async () => {
    if (!state.settings.readUrl) return;
    setPulling(true);
    try {
      const response = await fetch(state.settings.readUrl);
      if (!response.ok) throw new Error('Pull failed');
      const remote = await response.json();
      if (remote.players && remote.matches) {
        setState((prev) => ({ ...prev, players: remote.players, matches: remote.matches }));
        log('Shared state pulled');
      }
    } catch {
      log('Shared state pull failed');
    } finally {
      setPulling(false);
    }
  };

  useEffect(() => {
    if (!state.settings.autoSync || !state.settings.syncIntervalSec) return;
    const id = setInterval(() => {
      pushToSheet();
      pullSharedState();
    }, Math.max(5, Number(state.settings.syncIntervalSec)) * 1000);
    return () => clearInterval(id);
  }, [state.settings.autoSync, state.settings.syncIntervalSec, state.settings.webhookUrl, state.settings.readUrl, state.players, state.matches]);

  return (
    <div className="grid two-col">
      <Card title="Live spreadsheet sync">
        <div className="stack">
          <label className="field"><span>POST webhook URL</span><input value={state.settings.webhookUrl} onChange={(e) => updateSettings({ webhookUrl: e.target.value })} placeholder="Google Apps Script or API endpoint" /></label>
          <label className="field"><span>GET shared data URL</span><input value={state.settings.readUrl} onChange={(e) => updateSettings({ readUrl: e.target.value })} placeholder="Optional shared JSON feed" /></label>
          <label className="field"><span>Auto sync interval (sec)</span><input inputMode="numeric" value={state.settings.syncIntervalSec} onChange={(e) => updateSettings({ syncIntervalSec: e.target.value })} /></label>
          <label className="toggle"><input type="checkbox" checked={state.settings.autoSync} onChange={(e) => updateSettings({ autoSync: e.target.checked })} /><span>Auto sync across tablets</span></label>
          <div className="btn-row">
            <button className="primary-btn" onClick={pushToSheet}>{syncing ? 'Syncing...' : 'Push to spreadsheet'}</button>
            <button className="secondary-btn" onClick={pullSharedState}>{pulling ? 'Pulling...' : 'Pull shared data'}</button>
          </div>
          <div className="note">This works offline on one tablet. For 5 tablets simultaneously, connect both URLs to the same backend or Google Apps Script service.</div>
        </div>
      </Card>
      <Card title="Recent sync activity">
        <div className="stack scroll-area">
          {state.syncLog.length === 0 && <div className="muted">No sync events yet.</div>}
          {state.syncLog.map((item) => <div key={item.id} className="list-item"><div>{item.message}</div><div className="muted small">{new Date(item.createdAt).toLocaleString()}</div></div>)}
        </div>
      </Card>
    </div>
  );
}

function History({ state }) {
  return (
    <Card title="Recent matches">
      <div className="stack">
        {state.matches.length === 0 && <div className="muted">No saved matches yet.</div>}
        {state.matches.slice(0, 20).map((m) => (
          <div key={m.id} className="list-item">
            <div>
              <div className="item-title">{m.title}</div>
              <div className="muted small">{m.type} • {new Date(m.createdAt).toLocaleString()}</div>
            </div>
            <div className="badge">{m.playerIds.length} players</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function App() {
  const [state, setState] = useState(loadState());
  const [tab, setTab] = useState('dashboard');

  useEffect(() => {
    saveState(state);
  }, [state]);

  const resetAll = () => {
    if (window.confirm('Reset all app data?')) setState(starterState);
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-logo-wrap"><img src="/logo.png" alt="Ogmore Valley Darts Academy logo" className="hero-logo" /></div>
        <div className="hero-copy">
          <div className="eyebrow">Tablet scoring suite</div>
          <h1>Ogmore Valley Darts Academy</h1>
          <p>Player registration, X01, Cricket, Killer, stats dashboard, match history, and live spreadsheet sync setup for academy sessions.</p>
        </div>
        <div className="hero-actions">
          <div className="status-pill">{state.settings.autoSync ? 'Auto sync on' : 'Offline mode'}</div>
          <div className="btn-row wrap">
            <button className="secondary-btn" onClick={() => setState(loadState())}>Reload</button>
            <button className="danger-btn" onClick={resetAll}>Reset</button>
          </div>
        </div>
      </header>

      <nav className="tab-row main-tabs">
        <TabButton active={tab === 'dashboard'} onClick={() => setTab('dashboard')}>Dashboard</TabButton>
        <TabButton active={tab === 'players'} onClick={() => setTab('players')}>Players</TabButton>
        <TabButton active={tab === 'games'} onClick={() => setTab('games')}>Games</TabButton>
        <TabButton active={tab === 'sync'} onClick={() => setTab('sync')}>Sync</TabButton>
        <TabButton active={tab === 'history'} onClick={() => setTab('history')}>History</TabButton>
      </nav>

      <main>
        {tab === 'dashboard' && <Dashboard state={state} />}
        {tab === 'players' && <PlayerManager state={state} setState={setState} />}
        {tab === 'games' && <Games state={state} setState={setState} />}
        {tab === 'sync' && <SyncPanel state={state} setState={setState} />}
        {tab === 'history' && <History state={state} />}
      </main>
    </div>
  );
}
