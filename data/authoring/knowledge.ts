import { readFileSync } from "node:fs";
import path from "node:path";
import { list, rank } from "./rank";
import type { AuthoredText } from "./types";

const q = (question: Omit<AuthoredText, "kind" | "category">): AuthoredText => ({
  kind: "text",
  category: "knowledge",
  ...question,
});

const handPicked: AuthoredText[] = [
  q({
    id: "tactical-motifs",
    family: "words",
    prompt: "Name a chess tactic or tactical motif.",
    difficulty: 1,
    tiers: {
      king: ["Plachutta"],
      pawn: [
        "Fork | Double Attack | Knight Fork | Pawn Fork | Family Fork | Royal Fork | Forking",
        "Pin | Absolute Pin | Relative Pin | Pinning",
      ],
      knight: [
        "Skewer",
        "Discovered Attack | Discovery | Discovered Check | Discover Check | Discover Attack | Disco",
      ],
      bishop: [
        "Sacrifice | Sac | Exchange Sacrifice | Queen Sacrifice",
        "Double Check",
        "Back-Rank Mate | Back Rank | Back Rank Weakness | Back Rank Checkmate",
        "Deflection",
        "Smothered Mate",
      ],
      rook: [
        "Zwischenzug | Intermezzo | In-between Move | Intermediate Move | Zwischenschach",
        "Removing the Defender | Remove the Defender | Undermining | Removal of the Guard | Removing the Guard | Capturing the Defender",
        "Decoy | Attraction | Luring",
        "Overloading | Overload | Overloaded Piece | Overworked Piece | Overworking",
        "X-Ray | X-Ray Attack | X-Ray Defense",
        "Trapped Piece | Trapping | Trap | Trapping a Piece",
        "Zugzwang",
        "Perpetual Check | Perpetual",
        "Interference",
      ],
      queen: [
        "Windmill | See-Saw | Seesaw",
        "Desperado",
        "Clearance | Line Clearance | Clearance Sacrifice | Square Clearance",
        "Battery | Alekhine's Gun",
        "Greek Gift | Greek Gift Sacrifice | Classical Bishop Sacrifice",
        "Underpromotion | Under Promotion",
        "Quiet Move",
        "Cross-Check",
        "Stalemate Trick | Stalemate | Swindle",
        "Breakthrough | Pawn Breakthrough",
        "King Hunt",
        "Blocking | Block | Self Block | Blockade",
        "Demolition | Demolition of Pawn Structure",
        "Hanging Piece | Undefended Piece | Loose Piece",
        "Counterattack | Counter Threat",
        "Mate Threat",
        "Simplification",
        "Novotny",
        "Grimshaw",
        "Promotion | Pawn Promotion",
        "En Passant",
        "Double Bishop Sacrifice | Lasker's Combination",
      ],
    },
    rejects: ["Castling", "Checkmate", "Check", "Mate", "Gambit"],
  }),
  q({
    id: "promotion-pieces",
    family: "words",
    prompt: "Name a piece that a pawn can become when it promotes.",
    difficulty: 1,
    tiers: {
      pawn: ["Queen"],
      knight: ["Knight | Horse"],
      bishop: ["Rook | Castle"],
      rook: ["Bishop"],
    },
    rejects: ["King", "Pawn"],
  }),
  q({
    id: "ways-to-draw",
    family: "words",
    prompt: "Name a way a chess game can end in a draw.",
    difficulty: 1,
    tiers: {
      king: ["Dead Position"],
      pawn: ["Stalemate"],
      knight: [
        "Threefold Repetition | Repetition | Three Move Repetition | Three-fold | 3 fold repetition | Draw by Repetition | Threefold | Repeating Moves",
      ],
      bishop: [
        "Agreement | Agree | Agree to a draw | Players agree | Mutual Agreement | Draw by Agreement | Draw Offer | Agreed Draw | Offer a Draw",
        "Insufficient Material | Insufficient Mating Material | Lack of Material | Not Enough Material",
      ],
      rook: [
        "Fifty-Move Rule | 50 move rule | 50 moves | Fifty Moves | 50 move draw",
        "Perpetual Check | Perpetual",
      ],
      queen: [
        "Seventy-Five-Move Rule | 75 move rule | 75 moves | Seventy Five Moves",
        "Fivefold Repetition | 5 fold repetition | Fivefold",
        "Timeout versus Insufficient Material | Timeout vs Insufficient Material | Time out vs Insufficient Material",
      ],
    },
    rejects: ["Checkmate", "Resignation", "Resign", "Timeout", "Flagging"],
  }),
  q({
    id: "e2-to-e4",
    family: "vision",
    prompt: "Name a type of piece that can move from e2 to e4 in one move on an empty board.",
    difficulty: 1,
    tiers: { pawn: ["Pawn"], knight: ["Queen", "Rook | Castle"] },
    rejects: ["King", "Knight", "Horse", "Bishop"],
  }),
  q({
    id: "checkmate-patterns",
    family: "words",
    prompt: "Name a checkmate pattern that has its own name.",
    difficulty: 3,
    tiers: {
      king: ["Balestra Mate | Balestra"],
      pawn: [
        "Back-Rank Mate | Back Rank | Back Rank Checkmate",
        "Scholar's Mate | Scholars Checkmate | Four Move Checkmate | 4 move checkmate | Scholars",
      ],
      knight: [
        "Smothered Mate | Smothered | Smothered Checkmate | Philidor's Mate",
        "Fool's Mate | Two Move Checkmate | Fools Checkmate | Fools",
      ],
      bishop: [
        "Ladder Mate | Ladder | Lawnmower Mate | Lawnmower | Rook Roller | Staircase Mate | Two Rook Mate",
        "Anastasia's Mate | Anastasia",
        "Arabian Mate | Arabian",
      ],
      rook: [
        "Opera Mate | Opera",
        "Boden's Mate | Boden",
        "Légal's Mate | Legal Mate | Legal Trap | Legal",
        "Epaulette Mate | Epaulette | Epaulet Mate",
        "Morphy's Mate | Morphy",
        "Hook Mate | Hook",
        "Dovetail Mate | Dovetail | Cozio's Mate | Cozio",
      ],
      queen: [
        "Damiano's Mate | Damiano",
        "Damiano's Bishop Mate",
        "Greco's Mate | Greco",
        "Lolli's Mate | Lolli",
        "Max Lange's Mate | Max Lange",
        "Réti's Mate | Reti",
        "Blackburne's Mate | Blackburne",
        "Anderssen's Mate | Anderssen",
        "Pillsbury's Mate | Pillsbury",
        "Corridor Mate | Corridor",
        "Swallow's Tail Mate | Swallows Tail | Gueridon Mate | Gueridon",
        "Kill Box Mate | Kill Box | Box Mate",
        "Vuković's Mate | Vukovic",
        "Triangle Mate | Triangle",
        "Suffocation Mate | Suffocation",
        "Mayet's Mate | Mayet",
        "Blind Swine Mate | Blind Swine | Pigs on the Seventh",
        "Corner Mate",
        "Railroad Mate | Railroad",
        "David and Goliath Mate | David and Goliath | Pawn Mate",
        "H-File Mate",
        "Double Bishop Mate | Two Bishop Mate",
        "Bishop and Knight Mate | Knight and Bishop Mate",
        "Support Mate | Queen Mate | Kiss of Death",
        "Diagonal Corridor Mate",
        "Help Mate | Helpmate",
      ],
    },
    rejects: ["Stalemate"],
  }),
  q({
    id: "borrowed-words",
    family: "words",
    prompt: "Name a chess term borrowed from a language other than English.",
    difficulty: 3,
    tiers: {
      king: ["Pion Coiffé"],
      pawn: ["En Passant | Passant", "Zugzwang"],
      knight: ["Fianchetto", "Gambit | Gambetto"],
      bishop: ["J'adoube | Jadoube | J adoube", "Zwischenzug", "En Prise", "Blitz"],
      rook: ["Tempo", "Luft", "Checkmate | Shah Mat | Mate", "Intermezzo", "Patzer", "Zeitnot"],
      queen: [
        "Kibitzer | Kibitz",
        "Desperado",
        "Kriegspiel",
        "Tabiya | Tabia",
        "Rook | Rukh",
        "Zwischenschach",
        "Sitzfleisch",
        "Fingerfehler",
        "Endspiel",
        "Giuoco Piano",
        "Giuoco Pianissimo",
        "Shah",
        "Chess",
        "Pawn",
        "Trébuchet",
        "Guéridon",
        "Épaulette",
        "Isolani",
        "Maskirovka",
        "Gardez",
        "Wunderkind",
        "Caïssa",
        "Grandmaster | Grossmeister",
        "Blitzkrieg",
        "Chaturanga",
        "Shatranj",
        "Finesse",
        "Nachspiel",
        "Vorspiel",
        "Tour de force",
      ],
    },
    rejects: ["Elo", "Elo rating", "King", "Queen", "Knight"],
  }),
  q({
    id: "pawn-terms",
    family: "words",
    prompt: "Name a term for a kind of pawn or a pawn structure.",
    difficulty: 2,
    tiers: {
      king: ["Boleslavsky Hole"],
      pawn: [
        "Passed Pawn | Passed | Passer",
        "Doubled Pawns | Doubled Pawn | Doubled | Double Pawn | Double Pawns",
      ],
      knight: [
        "Isolated Pawn | Isolated | Isolani | Isolated Queen's Pawn | IQP",
        "Pawn Chain | Chain",
      ],
      bishop: [
        "Backward Pawn | Backward | Backwards Pawn",
        "Connected Pawns | Connected | Connected Passed Pawns",
        "Pawn Island | Pawn Islands | Island",
      ],
      rook: [
        "Hanging Pawns | Hanging Pawn | Hanging",
        "Tripled Pawns | Tripled Pawn | Tripled | Triple Pawns",
        "Poisoned Pawn | Poisoned",
        "Pawn Majority | Majority",
        "Pawn Storm",
        "Protected Passed Pawn",
      ],
      queen: [
        "Outside Passed Pawn | Outside Passer",
        "Candidate Pawn | Candidate Passed Pawn",
        "Pawn Phalanx | Phalanx | Pawn Duo | Duo",
        "Hedgehog",
        "Stonewall",
        "Maróczy Bind | Maroczy",
        "Carlsbad Structure | Carlsbad",
        "Pawn Break | Lever | Pawn Lever",
        "Blockaded Pawn",
        "Overextended Pawn",
        "Rook Pawn",
        "Central Pawn | Center Pawn",
        "Wing Pawn",
        "Pawn Center | Classical Center",
        "Minority Attack",
        "Pawn Wall | Wall",
        "Split Pawns",
        "Fixed Pawn",
        "Pawn Shield | Pawn Cover",
        "Benoni Structure",
        "Quadrupled Pawns",
        "Scheveningen Structure",
        "Gambit Pawn",
        "Weak Pawn",
        "Botvinnik Triangle",
        "Knight Pawn",
        "Bishop Pawn",
      ],
    },
    rejects: ["En Passant"],
  }),
  q({
    id: "endgame-ideas",
    family: "words",
    prompt: "Name a well-known endgame position, technique or principle.",
    difficulty: 5,
    tiers: {
      king: ["Umbrella"],
      pawn: ["Opposition | The Opposition | Direct Opposition | Distant Opposition", "Zugzwang"],
      knight: [
        "Lucena Position | Lucena | Building a Bridge | Bridge Building | Build a Bridge | Bridge",
        "Philidor Position | Philidor | Philidor Defense | Third Rank Defense | Sixth Rank Defense",
      ],
      bishop: [
        "Triangulation",
        "Square of the Pawn | Rule of the Square | Pawn Square",
        "Fortress",
        "Opposite-Colored Bishops | Opposite Color Bishops | Opposite Colored Bishop Ending",
      ],
      rook: [
        "Vancura Position | Vancura",
        "Réti Study | Reti Manoeuvre | Reti Maneuver | Reti Endgame | Reti Idea | Reti",
        "Wrong Bishop | Wrong Rook Pawn | Wrong Colored Bishop",
        "Promotion | Pawn Promotion | Queening",
        "King Activity | Active King | Activate the King | Centralize the King",
        "Ladder Mate | Two Rook Mate",
      ],
      queen: [
        "Saavedra Position | Saavedra",
        "Trébuchet",
        "Tarrasch Rule | Rooks Behind Passed Pawns | Rook Behind Passed Pawn",
        "Shouldering | Bodycheck | Shoulder Charge",
        "Outflanking",
        "Corresponding Squares | Sister Squares | Related Squares",
        "Underpromotion",
        "Breakthrough | Pawn Breakthrough",
        "Short-Side Defense",
        "Cochrane Defense",
        "Centurini Position | Centurini",
        "Second-Rank Defense",
        "Key Squares | Critical Squares",
        "W Manoeuvre | W Maneuver",
        "Deletang's Triangles | Deletang",
        "Two Weaknesses | Principle of Two Weaknesses",
        "Outside Passed Pawn",
        "Cutting Off the King | Cut Off",
        "Stalemate Trick | Stalemate",
        "Troitsky Line | Troitzky Line",
        "Karstedt Fortress",
        "Lasker's Manoeuvre | Lasker Maneuver",
        "Active Rook",
        "Queen versus Pawn",
        "Checking Distance",
        "Do Not Hurry",
      ],
    },
  }),
];

/** Chess terms, best known first. The glossary fixture adds the rest as queens. */
const TERMS = list(`
Checkmate | Mate | Check mate; Check; Pawn; Queen; King; Castling | Castle; Knight | Horse; Bishop; Rook; Stalemate; En Passant; Gambit
Opening; Fork; Pin; Skewer; Blunder; Endgame | End Game; Sacrifice | Sac; Promotion | Promote; Draw; Resign | Resignation; Capture; Attack
Defense | Defend; Discovered Attack; Discovered Check; Double Check; Grandmaster | GM; Elo | Elo Rating; Blitz; Bullet; Rapid; Tactic | Tactics; Strategy; Zugzwang
Fianchetto; Passed Pawn; Middlegame | Middle Game; Back Rank | Back Rank Mate; Smothered Mate; Scholar's Mate; Fool's Mate; Chess; Chessboard | Chess Board | Board; Chess Clock | Clock; Checkmate Pattern
Brilliant Move | Brilliancy | Brilliant; Mistake; Inaccuracy; Exchange; Trade; Tempo; Development | Develop; Center | Center Control; File; Rank; Diagonal; Square
Open File; Half-Open File | Semi-Open File; Isolated Pawn; Doubled Pawns | Doubled Pawn; Backward Pawn; Pawn Chain; Pawn Structure; Pawn Storm; Pawn Island; Outpost; Opposition; Perpetual Check | Perpetual
Threefold Repetition | Three-fold Repetition; Fifty-Move Rule | 50 Move Rule; Insufficient Material; Time Control; Time Trouble; Touch-Move | Touch Move; Tournament; Swiss System | Swiss; Round Robin | Round-Robin; Candidates Tournament | Candidates; FIDE; Arbiter
International Master | IM; FIDE Master | FM; Candidate Master | CM; World Champion | World Championship; Notation | Algebraic Notation; PGN; FEN; Variation; Line; Trap; Theory; Book Move | Book
Zwischenzug; Intermezzo; Deflection; Decoy; Desperado; Windmill; X-Ray | X-Ray Attack; Battery; Overloading | Overload | Overloaded Piece; Interference; Clearance; Underpromotion | Under Promotion
Kingside; Queenside; Minor Piece; Major Piece; Material; Initiative; Compensation; Combination; Calculation | Calculate; Counterplay; Counterattack; Prophylaxis; Positional Play | Positional; Space; Weak Square | Weakness
Bishop Pair; Bad Bishop; Good Bishop; Opposite-Colored Bishops | Opposite Colored Bishops; Fortress; Triangulation; Tablebase | Endgame Tablebase; Lucena Position | Lucena; Philidor Position | Philidor; Ladder Mate; King Safety; King Hunt; Knight Fork
Hanging | Hanging Piece; En Prise; Luft; J'adoube; Kibitzer | Kibitz; Patzer; Swindle; Simultaneous Exhibition | Simul; Blindfold Chess | Blindfold; Correspondence Chess; Chess960; Bughouse; Engine; Annotation; Analysis
Quiet Move; Queen Sacrifice; Queen's Gambit; Rook Lift; Rating; Repetition; Royal Fork; Undermining; Unpin; Trapped Piece; Threat; Tiebreak; Team Match; Triple Pawns | Tripled Pawns; Transposition; Undefended; Vulnerable; Waiting Move; White; Win; Wing; World Cup; Winning Position; Woodpusher
Active; Advantage; Adjournment; Armageddon | Armageddon Game; Absolute Pin; Black; Bind; Blockade; Breakthrough; Bye; Cramped; Connected Rooks; Closed Position; Critical Square; Distant Opposition; Doubled Rooks; Dead Draw
Flag | Flagging; Forced Move | Forced Mate | Forced; Forfeit; Free Pawn; Flank; Greek Gift; Gambit Accepted; Gambit Declined; Handicap; Hole; Hypermodern; Illegal Move; Increment; Isolani; Interpose; Kingside Castling; Loose Piece; Long Castle; Legal Move; Losing Position
Mating Net; Maneuver; Mainline | Main Line; Majority; Minority Attack; Match; Novelty; Notate; Norm; Overextended; Open Game; Overprotection; Odds; Open Position; Prepared | Preparation; Poisoned Pawn; Piece; Pairing; Rook Pawn; Relative Pin; Scoresheet; Skittles; Simplify | Simplification; Tabiya; Zeitnot; Zwischenschach
`);
const glossary = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "../fixtures/glossary.json"), "utf8"),
) as { terms: string[] };

/** People also reach for opening names when asked for chess terms. */
const OPENING_TERMS = list(
  "Sicilian Defense; Scotch Game; Slav Defense; Spanish Game; Caro-Kann Defense; Queen's Gambit; Ruy Lopez; Pirc Defense; London System; Italian Game; King's Indian Defense; French Defense; English Opening; Dutch Defense; Vienna Game; Benoni Defense; Catalan Opening; Bird Opening; Evans Gambit; Fried Liver Attack; Nimzo-Indian Defense; Petrov's Defense; Scandinavian Defense; Alekhine Defense; Four Knights Game; King's Gambit; Bongcloud Attack; Najdorf Variation; Dragon Variation; Danish Gambit",
);

const term = (letters: string, label: string, difficulty: 1 | 2 | 3): AuthoredText => {
  const fits = (name: string) => letters.includes(name[0]!.toLowerCase());
  const known = TERMS.flatMap((line) => {
    const names = line.split("|").map((s) => s.trim());
    const first = names.find(fits);
    return first ? [[first, ...names.filter((n) => n !== first && fits(n))].join(" | ")] : [];
  });
  return q({
    id: `terms-${letters[0]}`,
    family: "term-letters",
    prompt: `Name a chess term that starts with ${label}.`,
    difficulty,
    tiers: rank(known),
    tail: [...glossary.terms, ...OPENING_TERMS].filter(fits),
  });
};

type Ranked = {
  id: string;
  prompt: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  answers: string;
  exact?: true;
  rejects?: string;
};
const ranked = ({ answers, rejects, ...rest }: Ranked): AuthoredText =>
  q({ family: "words", ...rest, tiers: rank(list(answers)), rejects: list(rejects ?? "") });

const words: AuthoredText[] = [
  term("ab", "A or B", 1),
  term("c", "C", 1),
  term("def", "D, E or F", 1),
  term("ghijkl", "any letter from G to L", 1),
  term("mno", "M, N or O", 2),
  term("p", "P", 1),
  term("qr", "Q or R", 1),
  term("s", "S", 1),
  term("tuvwxyz", "any letter from T to Z", 2),
  ranked({
    id: "pieces",
    prompt: "Name a chess piece.",
    difficulty: 1,
    answers: "King; Queen; Knight | Horse; Rook | Castle | Tower; Bishop; Pawn",
  }),
  ranked({
    id: "everyday-words",
    prompt: "Name a chess word or phrase people use in everyday life.",
    difficulty: 1,
    answers:
      "Checkmate; Pawn | Pawns | Just a pawn; Stalemate; Gambit | Opening Gambit; Check | In check | Keep in check; Endgame | End game; Your move; Strategy; King; Queen; Opening | Opening Move; Knight in shining armor | Knight | White Knight; Sacrifice | Queen Sacrifice; Grandmaster; Castle; Playing chess not checkers | Chess not checkers | Playing chess | 4D chess | 3D chess | 5D chess; Think ahead | Thinking three moves ahead | Three moves ahead | Moves ahead; Draw; Zugzwang; Blitz; Black and white; Checkered; Counterattack; Rookie | Rook; Bishop; Blunder; Resign; Promotion; Attack; Defense; Outflank; Power move; Forced move; Chess piece | Chess pieces; Chess match | Chess game; Board; Tactics | Tactic; Trap; Fork; Pin; Swindle; Tempo; Exchange; Development; Clock is ticking; Pawn sacrifice; Checks and balances; Exchequer",
  }),
  ranked({
    id: "tournament-objects",
    prompt: "Name something you would see at a chess tournament.",
    difficulty: 1,
    answers:
      "Chess board | Board | Chessboard | Boards; Chess pieces | Pieces | Chess set | Set | Chessmen; Clock | Chess clock | Timer | Digital clock; Players | Player | Chess players | People | Opponent; Tables | Table; Chairs | Chair; Score sheet | Scoresheet | Notation sheet | Scorebook; Arbiter | Referee | Judge | Tournament director; Pen | Pencil | Pens; Water | Water bottle | Bottle of water; Trophy | Trophies | Medal | Prize; Coffee | Tea; Spectators | Audience | Crowd | Fans; Grandmaster | Grandmasters | GM; Pairings | Pairing sheet | Pairing list; Cameras | Camera | Photographer; Name cards | Name card | Name plate | Name tag; Flags | Flag; Standings | Crosstable | Results; Snacks | Food | Chocolate | Banana; Coach | Coaches | Parents; Kids | Children; Laptop | Computer; Live broadcast | Commentators | Commentary | Screen | Screens; Metal detector | Scanner; Extra queen | Spare queen; Ropes | Rope; Bookstall | Books | Chess books | Bookshop; Suit | Suits | Blazer; Analysis room | Skittles room; Tablecloth; Phones locked away | Phone | Phones; Demonstration board; Sponsor banner | Sponsors | Banner; King; Queen; Rook; Knight; Bishop; Pawn; Handshake; DGT board | Electronic board; Headphones; Sweater; Badge | Lanyard",
  }),
  ranked({
    id: "titles",
    prompt: "Name a chess title a player can earn.",
    difficulty: 1,
    answers:
      "Grandmaster | GM | Grand Master; International Master | IM; FIDE Master | FM; Candidate Master | CM; World Champion | World Chess Champion; Woman Grandmaster | WGM | Women's Grandmaster; National Master | NM; Woman International Master | WIM; Woman FIDE Master | WFM; Woman Candidate Master | WCM; Master | Chess Master; Expert; Arena Grandmaster | AGM; Life Master; International Arbiter | IA; Senior Master; FIDE Arbiter | FA; National Champion; Correspondence Grandmaster; Arena International Master | AIM; Arena FIDE Master | AFM; Arena Candidate Master | ACM; FIDE Trainer | FT; FIDE Senior Trainer | FST",
  }),
  ranked({
    id: "speeds",
    prompt: "Name a speed or time format for a chess game.",
    difficulty: 1,
    answers:
      "Blitz; Bullet; Rapid; Classical | Classic | Standard; Daily | Correspondence | Correspondence Chess | Postal; Hyperbullet | Hyper Bullet; Ultrabullet | Ultra Bullet; 5 minutes | 5 min | 5+0 | Five minutes | 5 0 | 5 minute | 5; 10 minutes | 10 min | 10+0 | Ten minutes | 10 0 | 10 minute | 10; 1 minute | 1 min | 1+0 | One minute | 1 0 | 1; 3 minutes | 3 min | 3+0 | Three minutes | 3 0 | 3 minute | 3; Untimed | Unlimited | No clock | Casual; Armageddon; 3+2 | 3 2; 15+10 | 15 10 | 15 minutes; 30 minutes | 30 min | 30+0 | Half an hour; 2+1 | 2 1; 5+3 | 5 3 | 5+5; Freestyle; Action chess; Increment; Sudden death; 60 minutes | One hour | 1 hour; 90 minutes | 90+30 | 90 30; Lightning",
    exact: true,
  }),
  ranked({
    id: "move-ratings",
    prompt: "Name a label that game review might give a move, such as on Chess.com.",
    difficulty: 1,
    answers:
      "Blunder; Brilliant | Brilliant Move; Mistake; Great | Great Move | Great Find; Best | Best Move; Inaccuracy; Excellent; Good | Good Move; Book | Book Move; Miss | Missed Win; Forced; Checkmate; Interesting; Dubious; Only Move; Missed Mate; Critical",
  }),
  ranked({
    id: "special-moves",
    prompt: "Name a special move or rule that surprises new chess players.",
    difficulty: 1,
    answers:
      "En Passant; Castling | Castle; Promotion | Pawn Promotion | Queening | Promote; Stalemate; Pawns moving two squares | Two squares | Double move | Double step | Pawn double step | Pawn can move two squares; Underpromotion | Under promotion; Touch-Move | Touch move | Touch move rule; Threefold Repetition | Repetition | Three-fold Repetition; Fifty-Move Rule | 50 Move Rule; Knights jumping over pieces | Knight jump | Knights jump | Jumping | Knight can jump; Pawns capture diagonally | Diagonal capture | Pawn captures; Insufficient Material; Kingside Castling | Short Castling; Queenside Castling | Long Castling; Double Check; Perpetual Check; Discovered Check; Agreeing to a draw | Draw offer | Draw; Resigning | Resignation; Losing on time | Flagging | Time; Dead Position; Illegal move; Pin | Pinned piece",
  }),
  ranked({
    id: "castling-obstacles",
    prompt: "Name something that stops you from castling.",
    difficulty: 1,
    answers:
      "The king has moved | King moved | King already moved | Moved king | You moved your king | Moving the king; Being in check | Check | In check | You are in check | King in check | King is in check; A piece in the way | Piece in between | Pieces in between | Piece in the way | Pieces in the way | Blocked | Pieces between | Piece between; The rook has moved | Rook moved | Rook already moved | Moved rook | Moving the rook; Castling through check | Through check | Passing through check | Passes through check | Moving through check | Attacked square; Castling into check | Into check | Ends in check | Landing in check; The rook was captured | Rook captured | No rook | Rook taken | Rook is gone; You already castled | Already castled | Castled already",
  }),
  ranked({
    id: "ways-to-end",
    prompt: "Name a way a chess game can end.",
    difficulty: 1,
    answers:
      "Checkmate | Mate; Stalemate; Resignation | Resign | Resigning | Giving up | Quit | Forfeit; Draw | Agreement | Draw by agreement | Draw offer; Time | Timeout | Running out of time | Out of time | Flag | Time runs out | On time; Threefold Repetition | Repetition | Draw by repetition; Insufficient Material; Fifty-Move Rule | 50 Move Rule; Perpetual Check; Abandonment | Abandoned | Disconnect | Leaving; Disqualification | Cheating | Disqualified; Illegal moves | Illegal move; No-show | Default; Fivefold Repetition; Seventy-Five-Move Rule | 75 Move Rule; Dead Position; Armageddon; Adjudication",
  }),
  ranked({
    id: "mating-material",
    prompt: "Besides your king, name a set of pieces that can force checkmate against a lone king.",
    difficulty: 1,
    answers:
      "Queen | One queen | A queen | Q; Rook | One rook | R; Two rooks | 2 rooks | Rook and rook | Rooks; Queen and rook | Rook and queen | Q and R; Two queens | 2 queens | Queens; Two bishops | 2 bishops | Bishop pair | Bishops | Bishop and bishop; Bishop and knight | Knight and bishop; Queen and bishop | Bishop and queen; Queen and knight | Knight and queen; Rook and bishop | Bishop and rook; Rook and knight | Knight and rook; Queen and pawn | Pawn and queen; Rook and pawn | Pawn and rook; Three knights | 3 knights; Pawn | A pawn | One pawn",
    rejects: "Two knights; 2 knights; Knight; Bishop; One bishop; One knight",
  }),
  ranked({
    id: "opening-goals",
    prompt: "Name something a good chess player tries to do in the opening.",
    difficulty: 1,
    answers:
      "Control the center | Center | Center control | Take the center | Control center | Centre | Controlling the center; Castle | Castling | Castle early | King safety | Protect the king | Keep the king safe; Develop pieces | Develop | Development | Develop your pieces | Develop knights | Develop bishops | Develop minor pieces | Developing; Avoid moving the queen early | Don't bring the queen out early | Keep the queen back | Not move the queen early; Avoid moving the same piece twice | Don't move the same piece twice | Not move a piece twice; Connect the rooks | Connect rooks; Move pawns | Push pawns | Move center pawns | Move a pawn | Pawns | Advance pawns; Attack | Attack the opponent | Pressure | Be aggressive | Checkmate | Win; Gain tempo | Tempo | Gain time; Set traps | Trap | Set a trap; Fianchetto | Fianchetto a bishop; Follow theory | Play theory | Theory | Know theory | Memorize openings; Take space | Space | Gain space; Avoid blunders | Not blunder | Don't blunder | Defend | Protect pieces; Knights before bishops; Open lines | Open files | Open lines for bishops; Win material | Take pieces | Capture pieces; Plan | Make a plan; Avoid weaknesses | Pawn structure | Good pawn structure; Play a gambit | Gambit | Sacrifice a pawn; Stop the opponent's plan | Prophylaxis; Trade pieces | Trade",
  }),
  ranked({
    id: "parts-of-the-game",
    prompt: "Name a phase, side or area of a chess game or board.",
    difficulty: 1,
    answers:
      "Opening; Endgame | End game | Ending; Middlegame | Middle game; Center | Centre | Middle; White; Black; Kingside | King side; Queenside | Queen side; File | Files | Column; Rank | Ranks | Row; Diagonal | Diagonals; Back rank | First rank; Square | Squares; Corner | Corners; Long diagonal; Seventh rank | 7th rank; Eighth rank | 8th rank; Open file; Light squares | White squares; Dark squares | Black squares; Edge | Rim; Flank | Wing; Half-open file | Semi-open file; Second rank; Outpost; Big center | Extended center",
  }),
];

export const knowledge: AuthoredText[] = [...handPicked, ...words];
