# Multiplayer blueprint

This is a design, not a feature. Nothing here is implemented, and the MVP contains no unused tables or abstractions for it.

## Goal

Two or more players join a private room by invite code, answer the same questions at the same moment, and watch each other's pieces climb.

## What can be reused as it is

| Existing module | Role in a match |
| --- | --- |
| `lib/questions/evaluate.ts` | Judges an answer. Knows nothing about days, sessions or UI |
| `lib/scoring/` | Piece to points, by frozen scoring version |
| `question_versions`, `accepted_answers` | Immutable question content |
| `lib/server/rate-limit.ts`, `route.ts` | Limits, validation and errors |
| `useProgression` | One instance per racer |

`GameService` stays specific to the daily challenge. A `MatchService` would sit beside it and call the same modules.

## Data model

- **match_rooms**: id, invite_code (unique while open), host_id, status (`lobby`, `playing`, `finished`, `abandoned`), max_players, scoring_version, current_round, created_at, expires_at
- **match_questions**: room_id, round, question_version_id, opens_at, deadline_at, closed_at
- **match_players**: room_id, player_id, seat, role (`player` or `spectator`), total_distance, connected_at, last_seen_at, finished_rank
- **match_attempts**: room_id, round, player_id, submitted_answer, canonical_answer, tier, distance, submitted_at; unique on (room_id, round, player_id)

Match results stay out of `game_sessions`, so daily rankings and streaks cannot be affected.

Invite codes use six characters from an alphabet without look-alikes (no 0/O or 1/I). They expire with the room, and join attempts are rate limited so codes cannot be guessed.

## Match flow

```
LOBBY → COUNTDOWN → ROUND_OPEN → ROUND_REVEAL → (next round) → FINISHED
```

1. The host creates a room. The server picks and freezes the question sequence, avoiding today's daily questions.
2. Players join by code and mark themselves ready. The host starts.
3. The server writes `opens_at` about three seconds ahead and `deadline_at` 25 seconds after that, then broadcasts both with the question. The question arrives early and every client reveals it at `opens_at`.
4. Players submit over HTTP. The server judges and stores each answer, and broadcasts only that the player has answered.
5. The round closes when everyone has answered or the deadline plus grace has passed. Only then are answers, pieces and points broadcast, so nobody can copy.
6. After the last round, players are ranked by total points. Equal totals share a rank, as they do in the daily game.

## Synchronised time

The daily game already measures the difference between the client and server clocks. For matches, take several samples when joining and keep the one with the shortest round trip. Always send absolute times, never "seconds left". Deadlines are enforced on the server.

## Transport

**Start with Supabase Realtime.**

- A private channel per room, authorised by Row Level Security on membership.
- *Broadcast* for round events, sent only by the server. *Presence* for who is connected.
- All writes go through the HTTP API, as they do today. A message is a hint; the database is the truth.

**Closing rounds on time.** Serverless functions cannot hold a timer. Any client may call an idempotent `POST /match/round/close` once the deadline has passed. The database checks the time and closes the round once, and a scheduled sweep handles rooms where everyone has left.

**Move to a dedicated WebSocket service** (one process or durable object per room) if rooms grow beyond roughly ten players, if public matchmaking is added, or if round timing needs to be tighter than Realtime allows. The event names and the HTTP contract can stay the same.

## Events

| Event | Payload |
| --- | --- |
| `room.updated` | players, readiness, host |
| `round.opened` | round, public question, opens_at, deadline_at |
| `player.answered` | player_id |
| `round.closed` | each player's answer, piece, points and new total |
| `match.finished` | final ranking |

Each event carries an increasing sequence number per room. A client that sees a gap refetches `GET /match/:id`.

## Reconnection

- `GET /match/:id` returns everything a client needs: status, round, deadlines, totals and the player's own attempts. Reconnecting is one request plus a resubscription.
- A missed round counts as a timeout. The match does not pause.
- If the host leaves, the longest-connected player becomes host.
- Rooms with nobody connected for five minutes are marked abandoned.

## Race view

One shared isometric board with a lane per player. The existing geometry has five lanes. After `round.closed`, every piece climbs its six steps at the same time, each with its own colour and name so that colour is never the only cue. Running totals sit beside the lanes. With more than five players, show the leaders and the viewer, and list the others beside the board. Spectators receive the same events and cannot submit.

## Fairness and abuse

- Answers and tiers are never broadcast while a round is open.
- Membership is checked on every request, not only on joining.
- Match questions may come from past daily challenges, so a match rewards recall but never affects the daily leaderboard.
- Limits apply to rooms per host, joins per address and messages per player.

## Suggested order of work

1. `MatchService` and tables, tested without a UI in the same way as `GameService`.
2. Lobby and invite codes.
3. Two-player rounds over Realtime.
4. The shared race view.
5. Reconnection, spectators, then larger rooms.
