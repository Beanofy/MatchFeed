import { settings, start, score, label, check } from './engine.mjs';
import { projectUrl, publishableKey } from './pages-config.js';

async function rpc(name, args) {
  if (!projectUrl || !publishableKey) throw Error('Online tournaments are awaiting the shared database connection.');
  const response = await fetch(projectUrl + '/rest/v1/rpc/mf_' + name, {
    method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(args), cache: 'no-store'
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.message || 'Tournament service unavailable.');
  return result;
}

export async function onlineRequest(id, input, key) {
  if (id === 'create') {
    const room = { teams: [], matches: [], pools: [], phase: 'Registration' };
    settings(room, input);
    return rpc('create', { initial_state: room });
  }
  if (!input) return rpc('read', { room_id: id });
  if (input.op === 'join') return rpc('join', {
    room_id: id, team_name: label(input.team), player_name: label(input.player)
  });
  const room = await rpc('read', { room_id: id });
  check(room.rev === input.rev, 'Tournament updated. Review the latest details and try again.');
  const revision = room.rev;
  delete room.rev;
  switch (input.op) {
    case 'settings':
      if (room.phase === 'Registration') settings(room, input);
      else room.name = label(input.name);
      break;
    case 'team': {
      const team = room.teams.find(t => t.id === input.id);
      check(team, 'Unknown team.');
      const name = label(input.team);
      check(!room.teams.some(t => t.id !== team.id && t.team.toLowerCase() === name.toLowerCase()), 'This team name is already registered.');
      Object.assign(team, { team: name, player: label(input.player) });
      break;
    }
    case 'start':
      check(room.phase === 'Registration', 'Tournament already started.');
      start(room);
      break;
    case 'score':
      check(room.phase !== 'Registration', 'Start the tournament first.');
      score(room, input);
      break;
    default: throw Error('Unknown action.');
  }
  return rpc('save', { room_id: id, host_key: key, expected_rev: revision, next_state: room });
}
