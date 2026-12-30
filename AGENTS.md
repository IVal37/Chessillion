# Chessillion

## Primary design rule: beginners can always answer

Every question must be broad enough that someone new to chess can give at least one accepted answer, even if it is only worth a pawn. Apply this to every new question and every change.

- Widen anything narrow: combine smaller countries, use a range of letters, loosen the filter.
- Accept what people actually type: surnames, nicknames, small typos, plain-language moves.
- Every question has at least ten accepted answers. The build refuses fewer.
- Hard answers earn more points. They must never be the only answers.

## Wording of questions

Write questions the way chess players and chess books do. Look a term up before using it, and ask the owner if still unsure.

- A move is "a move for White that targets the f7 square", "gives check", "delivers checkmate", "escapes check", "captures a piece or pawn", "promotes the pawn". Never "a White move that aims a piece at f7".
- White "opens with" a move and Black "replies". Openings "begin with" moves and go by their full names: "In the Italian Game (1. e4 e5 2. Nf3 Nc6 3. Bc4), name…". Otherwise "After 1. e4 e5, name…".
- Pieces "occupy" squares "in the starting position", "advance to" or "move to" them, and pawns "promote to" a piece.
- Keep it clear and concise. Never use a term and then define it: if a term needs explaining, leave it out and say the plain thing. "Name one of the 16 middle squares of the board", not "the extended center, the 16 squares in the middle".
- No doubled-up wording such as "tactic or tactical motif". One word that covers it is enough.
- Always err on the side of clarity. Never ask for something that is a matter of opinion, such as a "good" move.
- Pieces "target" squares, not "attack". A move targets a square only if the piece that moved bears on it right away, not a move later.
- A pawn is not a "piece": write "a piece or pawn".
- "Escapes check" covers moving the king, blocking and capturing.
- Say "variation", not "line" or "system", unless it is part of a name, as in the London System.
- A "defense" is Black's choice. White's openings, such as the London System or the Queen's Gambit, never count as one. Setups either side can play whatever the opponent does, such as the Cow, the Bongcloud and the Hippopotamus, count for both White and Black.
- "The Ruy Lopez (Spanish Opening)" and "Petrov's Defense (Russian Game)" go by both names. The Scandinavian goes by that one only. Players may type any common name.
- "The Candidates Tournament", not "the Candidates". A "time control" is a name or numbers: blitz or 3+2.

## Other standing rules

- One format: a question and a typed answer box. No draggable board. When a question sets up pieces on named squares, show them in a still picture (`board`) and leave the squares out of the text.
- Capital letters never matter, in names or in moves.
- Spelling gets a little help: small typos, and names written as they sound. The corrected answer replaces what is in the answer box, with a small "Is this what you meant?", and counts once the player submits it again. Only an answer that would be accepted is ever corrected. Never say that a guess was close, or accept an unfinished name.
- The title screen always comes first, with the button "Start today's challenge". Opening or reloading `/play` leads back to it unless a question's clock is running.
- That button sends the pawn up the path and through the castle gate, with the camera following. The doors shut behind it and the first question starts, not before. Any key or click skips the walk, and reduced motion leaves it out. "Continue today's challenge" and the start buttons on other pages go straight to the question. There is no ready screen.
- A wrong answer clears the box, says "Incorrect, try again" and can be retried until time runs out. The first accepted answer counts. When time runs out, whatever is in the answer box is sent as one last guess: its spelling is corrected without asking, and if it is still not accepted it earns 0 points.
- A turn has two separate full screens: the question with its answer box, then the board with the pawn climbing. Never show both at once.
- After an accepted answer, show the answer, the piece and the next button. No explanations.
- Each day has seven questions. The last is always a move.
- Each question has 40 seconds.
- Points are 10, 15, 30, 60, 85 and 100 from pawn to king, so seven questions make 700 at most. On the board screen the score is in the upper left, and what the answer earned pops up large beside it. No numbers on the board itself.
- The question screen is the hall inside the castle: stone walls, arched windows, torches, and a chequered floor with the gold path and the pawn on it. Everything the player needs is part of that room, never a card in front of it: the question is cut into a stone alcove framed like the windows, the seconds are on its keystone, 20 candles on its sill go out one by one, the answer goes on a wooden sign hanging below, and a position hangs beside it like a painting. Keep the windows, torches and pawn in view wherever they fit. Daylight in light mode, moonlight in dark mode.
- On a phone with its keyboard open, the clock, the question, any position and the answer box all stay in view, on small phones too. The header makes way and a position moves beside its question. The keyboard stays open after an incorrect answer.
- The board screen shows the whole climb, with the six turned pieces waiting on their squares, in pixels. Squares light up gold as the piece passes.
- Keep the interface minimal.
- The look is original pixel art in Chessillion's greens, ivory and gold, in the spirit of Krillion and its spinoffs without copying them. The title screen is a place: a pawn on a chessboard, facing a castle built from the back rank.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
