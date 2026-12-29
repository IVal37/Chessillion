import { list, rank } from "./rank";
import type { AuthoredText, OpeningSource } from "./types";

const q = (question: Omit<AuthoredText, "kind" | "category">): AuthoredText => ({
  kind: "text",
  category: "openings",
  ...question,
});

/** Names in `tiers` that match the dataset are merged with it; the dataset supplies the long tail. */
const handPicked: AuthoredText[] = [
  q({
    id: "openings-e4",
    family: "begins-with",
    prompt: "Name an opening that begins with 1. e4.",
    difficulty: 1,
    openings: { source: { kind: "families", prefix: "1. e4" }, rest: "queen" },
    tiers: {
      king: ["Fried Fox Defense"],
      pawn: [
        "Sicilian Defense",
        "Ruy Lopez | Spanish | Spanish Opening | Spanish Game",
        "Italian Game | Giuoco Piano | Italian",
      ],
      knight: [
        "French Defense",
        "Caro-Kann Defense | Caro Kann | Caro",
        "King's Gambit",
        "King's Pawn Game | King's Pawn Opening | King's Pawn",
      ],
      bishop: [
        "Scandinavian Defense | Center Counter | Center Counter Defense",
        "Scotch Game",
        "Fried Liver Attack | Fried Liver",
        "Pirc Defense",
        "Vienna Game",
        "Petrov's Defense | Petroff | Petroff Defense | Petrov | Russian Game | Russian Defense",
        "Philidor Defense",
        "Alekhine Defense | Alekhine's Defense",
      ],
      rook: [
        "Four Knights Game",
        "Modern Defense | Robatsch Defense",
        "Bishop's Opening",
        "Danish Gambit",
        "Evans Gambit | Evans",
        "Stafford Gambit | Stafford",
        "Smith-Morra Gambit | Smith-Morra | Morra Gambit",
        "Two Knights Defense | Two Knights",
        "Center Game",
        "Ponziani Opening",
        "Nimzowitsch Defense",
        "Bongcloud Attack | Bongcloud",
        "Wayward Queen Attack | Wayward Queen | Parham Attack",
        "Latvian Gambit",
        "Owen Defense | Owen's Defense",
        "King's Indian Attack | KIA",
      ],
    },
    rejects: [
      "Queen's Gambit",
      "London System",
      "London",
      "King's Indian Defense",
      "Nimzo-Indian Defense",
      "Nimzo Indian",
      "Slav Defense",
      "Slav",
      "Dutch Defense",
      "Dutch",
      "Catalan",
      "Grünfeld Defense",
      "Grünfeld",
      "English Opening",
      "English",
    ],
  }),
  q({
    id: "sicilian-variations",
    family: "variations",
    prompt: "Name a variation of the Sicilian Defense.",
    difficulty: 3,
    openings: {
      source: { kind: "variations", family: "Sicilian Defense", shortNames: ["Sicilian"] },
      rest: "queen",
    },
    tiers: {
      king: ["Brick Variation"],
      pawn: ["Najdorf Variation | Najdorf", "Dragon Variation | Dragon | Yugoslav Attack"],
      knight: [
        "Accelerated Dragon",
        "Alapin Variation | Alapin | c3 Sicilian",
        "Closed Sicilian | Closed | Closed Variation",
      ],
      bishop: [
        "Smith-Morra Gambit | Morra Gambit | Morra | Smith Morra",
        "Lasker-Pelikan Variation | Sveshnikov | Sveshnikov Variation | Pelikan | Pelikan Variation",
        "Grand Prix Attack | Grand Prix",
        "Scheveningen Variation",
        "Taimanov Variation",
        "Open Sicilian | Open",
      ],
      rook: [
        "Kan Variation | Paulsen Variation | Paulsen",
        "Classical Variation",
        "Nyezhmetdinov-Rossolimo Attack | Rossolimo | Rossolimo Variation | Rossolimo Attack",
        "Moscow Variation",
        "Hyperaccelerated Dragon | Hyper Accelerated Dragon",
        "Kalashnikov Variation",
        "Wing Gambit",
        "Richter-Rauzer Variation | Richter Rauzer | Rauzer",
        "Bowdler Attack",
        "Sozin Attack | Fischer-Sozin Attack",
      ],
    },
  }),
  q({
    id: "openings-d4-d5",
    family: "begins-with",
    prompt: "Name an opening that can begin with 1. d4 d5.",
    difficulty: 2,
    openings: { source: { kind: "families", prefix: "1. d4 d5" }, rest: "queen" },
    tiers: {
      king: ["Austrian Defense | Symmetrical Defense"],
      pawn: ["Queen's Gambit"],
      knight: [
        "Queen's Gambit Declined | QGD",
        "Queen's Gambit Accepted | QGA",
        "London System | London",
      ],
      bishop: ["Slav Defense | Slav", "Catalan Opening | Catalan", "Semi-Slav Defense | Semi Slav"],
      rook: [
        "Colle System | Colle",
        "Blackmar-Diemer Gambit | Blackmar Diemer | BDG",
        "Tarrasch Defense | Tarrasch",
        "Albin Countergambit | Albin",
        "Stonewall Attack | Stonewall",
        "Richter-Veresov Attack | Veresov | Veresov Opening | Richter Veresov",
        "Rapport-Jobava System | Jobava London | Jobava | Jobava London System",
      ],
      queen: [
        "Chigorin Defense | Chigorin",
        "Baltic Defense | Baltic",
        "Orthodox Defense",
        "Cambridge Springs Defense | Cambridge Springs",
        "Ragozin Defense | Ragozin",
        "Torre Attack | Torre",
        "Trompowsky Attack | Pseudo-Trompowsky | Trompowsky | Levitsky Attack | Hodgson Attack",
        "Marshall Defense",
        "Chebanenko Slav | Chebanenko",
        "Meran Variation | Meran",
        "Tartakower Defense | Tartakower",
        "Lasker Defense",
      ],
    },
    rejects: [
      "King's Indian Defense",
      "King's Indian",
      "Nimzo-Indian Defense",
      "Nimzo Indian",
      "Queen's Indian Defense",
      "Queen's Indian",
      "Dutch Defense",
      "Dutch",
    ],
  }),
  q({
    id: "openings-d4-nf6",
    family: "begins-with",
    prompt: "Name an opening that can begin with 1. d4 Nf6.",
    difficulty: 3,
    openings: { source: { kind: "families", prefix: "1. d4 Nf6" }, rest: "queen" },
    tiers: {
      king: ["Vulture Defense"],
      pawn: ["King's Indian Defense | King's Indian | KID"],
      knight: [
        "Nimzo-Indian Defense | Nimzo Indian | Nimzo",
        "London System | London",
        "Queen's Indian Defense | Queen's Indian",
      ],
      bishop: [
        "Grünfeld Defense | Grünfeld | Gruenfeld | Gruenfeld Defense",
        "Benoni Defense | Benoni | Modern Benoni",
        "Catalan Opening | Catalan",
        "Trompowsky Attack | Trompowsky",
      ],
      rook: [
        "Benko Gambit | Benko | Volga Gambit",
        "Bogo-Indian Defense | Bogo Indian | Bogo",
        "Budapest Gambit | Budapest | Budapest Defense",
        "Torre Attack | Torre",
        "Old Indian Defense | Old Indian",
        "Indian Defense | Indian Game",
        "Queen's Gambit Declined | QGD | Queen's Gambit",
      ],
      queen: [
        "Colle System | Colle",
        "Fajarowicz Gambit | Fajarowicz",
        "Jobava London | Jobava London System | Rapport-Jobava System",
        "Blackmar-Diemer Gambit | Blackmar Diemer",
      ],
    },
    rejects: ["Dutch Defense", "Dutch"],
  }),
  q({
    id: "gambits",
    family: "gambits",
    prompt: "Name a gambit.",
    difficulty: 2,
    openings: { source: { kind: "gambits" }, rest: "queen" },
    tiers: {
      king: ["Coca-Cola Gambit"],
      pawn: ["Queen's Gambit", "King's Gambit"],
      knight: ["Evans Gambit", "Danish Gambit"],
      bishop: [
        "Smith-Morra Gambit | Morra Gambit | Morra",
        "Scotch Gambit",
        "Benko Gambit | Volga Gambit",
        "Vienna Gambit",
        "Englund Gambit",
        "Stafford Gambit",
      ],
      rook: [
        "Budapest Gambit | Budapest",
        "Latvian Gambit",
        "Halloween Gambit",
        "Blackmar-Diemer Gambit | Blackmar Diemer",
        "Marshall Gambit | Marshall Attack | Marshall",
        "Elephant Gambit",
        "Albin Countergambit | Albin",
        "Göring Gambit",
        "Staunton Gambit",
        "Cochrane Gambit",
        "From's Gambit | From Gambit | From",
        "Wing Gambit",
        "Icelandic Gambit | Icelandic-Palme Gambit",
        "Muzio Gambit",
      ],
      queen: [
        "Tennison Gambit | Intercontinental Ballistic Missile Gambit | ICBM Gambit",
        "Jaenisch Gambit | Schliemann Gambit | Schliemann",
        "Falkbeer Countergambit | Falkbeer",
        "Fajarowicz Gambit",
        "Jerome Gambit",
        "Milner-Barry Gambit",
        "Geller Gambit",
        "Portuguese Gambit",
        "Nakhmanson Gambit",
        "Ponziani Countergambit",
        "Traxler Counterattack | Traxler | Wilkes-Barre",
        "Rousseau Gambit",
        "Fishing Pole",
      ],
    },
  }),
  q({
    id: "openings-places",
    family: "named-after",
    prompt: "Name an opening or variation named after a country, city, region or nationality.",
    difficulty: 1,
    tiers: {
      king: ["Saragossa Opening | Saragossa"],
      pawn: ["Sicilian Defense | Sicilian", "French Defense | French"],
      knight: [
        "Italian Game | Italian | Italian Opening",
        "English Opening | English | English Defense",
        "London System | London",
        "Spanish Opening | Spanish Game | Spanish",
      ],
      bishop: [
        "Scandinavian Defense | Scandinavian",
        "King's Indian Defense | Indian Defense | Queen's Indian Defense | Nimzo-Indian Defense | Bogo-Indian Defense | Old Indian Defense | King's Indian | Queen's Indian | Nimzo Indian | Indian | Indian Game | King's Indian Attack",
        "Scotch Game | Scotch | Scotch Gambit",
        "Vienna Game | Vienna | Vienna Gambit | Vienna Variation",
        "Dutch Defense | Dutch",
        "Berlin Defense | Berlin | Berlin Wall",
        "Catalan Opening | Catalan",
      ],
      rook: [
        "Russian Game | Russian Defense | Russian",
        "Budapest Gambit | Budapest | Budapest Defense",
        "Danish Gambit | Danish",
        "Polish Opening | Polish | Polish Defense",
        "Latvian Gambit | Latvian",
        "Slav Defense | Slav | Semi-Slav Defense | Semi Slav",
        "Leningrad Variation | Leningrad Dutch | Leningrad",
        "Scheveningen Variation | Scheveningen",
        "Moscow Variation | Moscow",
      ],
      queen: [
        "Hungarian Opening | Hungarian Defense | Hungarian",
        "Portuguese Opening | Portuguese Gambit | Portuguese Variation | Portuguese",
        "Icelandic Gambit | Icelandic",
        "Baltic Defense | Baltic",
        "Cambridge Springs Defense | Cambridge Springs",
        "Meran Variation | Meran | Semi-Meran Variation",
        "Norwegian Defense | Norwegian Variation | Norwegian | North Sea Defense",
        "Czech Defense | Czech Benoni | Czech Variation | Czech",
        "Irish Gambit | Irish",
        "Paris Opening | Paris Defense | Paris",
        "Riga Variation | Riga",
        "Arkhangelsk Variation | Archangel Variation | Archangelsk | Arkhangelsk | Archangel",
        "Mexican Defense | Mexican",
        "Belgrade Gambit | Belgrade",
        "Wilkes-Barre Variation | Wilkes Barre",
        "Carlsbad Variation | Carlsbad",
        "Volga Gambit | Volga",
        "Swedish Variation | Swedish Defense | Swedish",
        "Swiss Gambit | Swiss Variation",
        "Basque Opening | Basque Gambit | Basque",
        "Nürnberg Variation | Nuremberg Variation",
        "Yugoslav Attack | Yugoslav Variation | Yugoslav",
        "Dresden Opening | Dresden",
        "Amsterdam Attack | Amsterdam Variation | Amsterdam",
        "Valencia Opening | Valencia",
        "Jalalabad Variation | Jalalabad",
        "Venice Attack | Venice",
        "Brussels Gambit",
        "Portsmouth Gambit",
        "Edinburgh Variation",
        "Massachusetts Defense",
        "Manhattan Variation | Manhattan",
        "Westphalian Variation | Westphalia Defense | Westphalia",
        "Nordic Gambit | Nordic",
        "Argentine Variation | Buenos Aires Variation",
        "Finnish Variation",
        "Bulgarian Variation",
        "Austrian Attack | Austrian Defense | Austrian",
        "Albany Gambit",
        "Hastings Variation | Hastings",
        "American Attack",
        "Semmering Variation",
        "Kiev Variation",
        "Mannheim Variation | Mannheim",
        "Linares Variation",
        "Trieste Gambit",
        "Rio de Janeiro Variation | Rio Gambit | Rio",
        "Zürich Variation | Zurich Variation",
      ],
    },
    rejects: [
      "Caro-Kann Defense",
      "Caro Kann",
      "Benoni Defense",
      "Benoni",
      "Ruy Lopez",
      "St. George Defense",
    ],
  }),
  q({
    id: "ruy-lopez-variations",
    family: "variations",
    prompt: "Name a variation of the Ruy Lopez (Spanish Opening).",
    difficulty: 4,
    openings: {
      source: {
        kind: "variations",
        family: "Ruy Lopez",
        shortNames: ["Ruy Lopez", "Spanish", "Lopez"],
      },
      rest: "queen",
    },
    tiers: {
      king: ["Dilworth Variation | Dilworth"],
      pawn: ["Berlin Defense | Berlin | Berlin Wall | Closed Berlin Defense | Open Berlin Defense"],
      knight: [
        "Morphy Defense | Morphy",
        "Exchange Variation | Exchange",
        "Marshall Attack | Marshall | Marshall Gambit",
      ],
      bishop: [
        "Closed Ruy Lopez | Closed | Closed Variation | Closed Defense",
        "Open Ruy Lopez | Open | Open Variation | Open Defense",
        "Schliemann Defense | Schliemann | Jaenisch Gambit | Schliemann Gambit | Jaenisch",
      ],
      rook: [
        "Steinitz Defense | Steinitz | Old Steinitz Defense",
        "Classical Defense | Classical Variation | Cordel Defense",
        "Bird Variation | Bird's Defense | Bird",
        "Breyer Defense | Breyer | Breyer Variation",
        "Chigorin Defense | Chigorin | Chigorin Variation",
        "Zaitsev System | Zaitsev | Zaitsev Variation",
        "Arkhangelsk Variation | Archangel Variation | Archangel | Archangelsk",
        "Anti-Marshall | Anti Marshall Variation",
      ],
      queen: [
        "Cozio Defense | Cozio",
        "Smyslov Defense | Smyslov",
        "Norwegian Variation | Norwegian Defense | Taimanov Variation",
        "Fianchetto Defense | Smyslov-Barnes Defense | Barnes Defense",
        "Worrall Attack | Worrall",
        "Modern Steinitz Defense | Steinitz Defense Deferred | Neo-Steinitz",
        "Rio de Janeiro Variation | Rio Gambit",
        "Møller Defense | Moller",
        "Keres Defense",
        "Karpov Variation",
        "Riga Variation",
        "Noah's Ark Trap | Noah's Ark",
      ],
    },
  }),
  q({
    id: "french-variations",
    family: "variations",
    prompt: "Name a variation of the French Defense.",
    difficulty: 4,
    openings: {
      source: { kind: "variations", family: "French Defense", shortNames: ["French"] },
      rest: "queen",
    },
    tiers: {
      king: ["Orthoschnapp Gambit"],
      pawn: ["Advance Variation | Advance", "Exchange Variation | Exchange"],
      knight: ["Winawer Variation | Winawer"],
      bishop: ["Tarrasch Variation | Tarrasch", "Classical Variation | Classical"],
      rook: [
        "Rubinstein Variation | Rubinstein",
        "Steinitz Variation | Steinitz",
        "McCutcheon Variation | MacCutcheon | McCutcheon",
        "Burn Variation | Burn",
        "Alekhine-Chatard Attack | Alekhine Chatard | Chatard-Alekhine Attack",
        "King's Indian Attack | KIA",
        "Milner-Barry Gambit | Milner Barry",
        "Poisoned Pawn Variation | Poisoned Pawn",
      ],
      queen: [
        "Guimard Defense | Guimard",
        "Fort Knox Variation | Fort Knox",
        "Nimzowitsch Variation | Nimzowitsch System",
        "Monte Carlo Variation",
      ],
    },
  }),
  q({
    id: "openings-flank",
    family: "begins-with",
    prompt: "Name an opening that does not begin with 1. e4 or 1. d4.",
    difficulty: 3,
    openings: { source: { kind: "families", not: ["1. e4", "1. d4"] }, rest: "queen" },
    tiers: {
      king: ["Clemenz Opening"],
      pawn: ["English Opening"],
      knight: ["Réti Opening | Reti"],
      bishop: [
        "Bird Opening | Bird's Opening",
        "Nimzo-Larsen Attack | Larsen's Opening | Larsen Opening | Larsen | Nimzowitsch-Larsen Attack | Queen's Fianchetto Opening",
        "Grob Opening | Grob's Attack | Grob",
        "King's Indian Attack | KIA",
      ],
      rook: [
        "Polish Opening | Sokolsky Opening | Orangutan | Sokolsky | Orangutan Opening",
        "Hungarian Opening | King's Fianchetto Opening | Benko Opening",
        "Van't Kruijs Opening | Vant Kruijs",
        "Zukertort Opening",
        "Van Geet Opening | Dunst Opening | Dunst | Sleipnir Opening | Heinrichsen Opening",
      ],
    },
    rejects: [
      "Queen's Gambit",
      "Queen's Gambit Declined",
      "London System",
      "London",
      "Catalan",
      "Catalan Opening",
      "Trompowsky",
      "Colle System",
      "Colle",
      "Semi-Slav Defense",
      "Slav Defense",
      "King's Indian Defense",
      "Queen's Indian Defense",
      "Nimzo-Indian Defense",
      "Dutch Defense",
      "Italian Game",
      "Ruy Lopez",
      "King's Gambit",
      "Vienna Game",
      "Scotch Game",
      "Sicilian Defense",
      "Sicilian",
    ],
  }),
  q({
    id: "openings-people",
    family: "named-after",
    prompt: "Name an opening or variation named after a person.",
    difficulty: 2,
    tiers: {
      king: ["Damiano Defense | Damiano"],
      pawn: ["Ruy Lopez"],
      knight: [
        "Caro-Kann Defense | Caro Kann",
        "Alekhine's Defense | Alekhine Defense | Alekhine",
        "Najdorf Variation | Najdorf | Sicilian Najdorf",
      ],
      bishop: [
        "Réti Opening | Reti",
        "Petrov's Defense | Petrov | Petroff | Petroff Defense",
        "Philidor Defense | Philidor",
        "Evans Gambit | Evans",
        "Grünfeld Defense | Grünfeld | Gruenfeld",
        "Pirc Defense | Pirc",
        "Nimzo-Indian Defense | Nimzo Indian | Nimzowitsch Defense | Nimzowitsch | Nimzo",
        "Bird's Opening | Bird Opening | Bird | Bird's Defense",
      ],
      rook: [
        "Benko Gambit | Benko",
        "Smith-Morra Gambit | Morra Gambit | Morra",
        "Marshall Attack | Marshall | Marshall Gambit | Marshall Defense",
        "Winawer Variation | Winawer",
        "Trompowsky Attack | Trompowsky",
        "Alapin Variation | Alapin | Alapin's Opening",
        "Ponziani Opening | Ponziani",
        "Tarrasch Defense | Tarrasch | Tarrasch Variation",
        "Nimzo-Larsen Attack | Larsen's Opening | Larsen | Larsen Opening",
        "Grob's Attack | Grob | Grob Opening",
        "Sveshnikov Variation | Sveshnikov",
        "Colle System | Colle",
        "Owen's Defense | Owen | Owen Defense",
      ],
      queen: [
        "Torre Attack | Torre",
        "Richter-Veresov Attack | Veresov | Veresov Opening",
        "Albin Countergambit | Albin",
        "Chigorin Defense | Chigorin",
        "Rossolimo Variation | Rossolimo | Rossolimo Attack",
        "Taimanov Variation | Taimanov",
        "Kan Variation | Kan",
        "Richter-Rauzer Attack | Rauzer | Richter Rauzer",
        "Sozin Attack | Sozin",
        "Maróczy Bind | Maroczy | Maróczy Variation",
        "Breyer Variation | Breyer",
        "Zaitsev Variation | Zaitsev",
        "Steinitz Defense | Steinitz | Steinitz Variation | Steinitz Gambit",
        "Blackmar-Diemer Gambit | Blackmar Diemer",
        "Englund Gambit | Englund",
        "Greco Defense | Greco Gambit | Greco",
        "Anderssen's Opening | Anderssen",
        "Lasker Defense | Lasker | Lasker Variation",
        "Panov Attack | Panov-Botvinnik Attack | Panov",
        "Tartakower Defense | Tartakower | Tartakower Variation",
        "Rubinstein Variation | Rubinstein | Rubinstein System",
        "Bogo-Indian Defense | Bogo Indian | Bogoljubov Defense",
        "Blumenfeld Gambit | Blumenfeld | Blumenfeld Countergambit",
        "Staunton Gambit | Staunton",
        "Kieseritzky Gambit | Kieseritzky",
        "Muzio Gambit | Muzio",
        "Cochrane Gambit | Cochrane",
        "Traxler Counterattack | Traxler",
        "Jobava London System | Jobava London | Jobava",
        "Barnes Opening | Barnes Defense | Barnes",
        "Ware Opening | Ware",
        "Clemenz Opening | Clemenz",
        "Mieses Opening | Mieses",
        "Van't Kruijs Opening | Vant Kruijs",
        "Van Geet Opening | Van Geet | Dunst Opening | Dunst",
        "Amar Opening | Amar",
        "Kádas Opening | Kadas",
        "Sokolsky Opening | Sokolsky",
        "Zukertort Opening | Zukertort",
        "Morphy Defense | Morphy",
        "Schliemann Defense | Schliemann | Schliemann Gambit",
        "Cozio Defense | Cozio",
        "Janowski Variation | Janowski",
        "Botvinnik Variation | Botvinnik | Botvinnik System",
        "Ragozin Defense | Ragozin",
        "Fajarowicz Gambit | Fajarowicz",
        "Keres Attack | Keres | Keres Variation",
        "Max Lange Attack | Max Lange",
        "Göring Gambit | Goring Gambit",
        "From's Gambit | From Gambit",
        "Karpov Variation | Karpov",
        "Smyslov Variation | Smyslov | Smyslov Defense",
        "Capablanca Variation | Capablanca",
        "Kalashnikov Variation | Kalashnikov",
        "Bronstein-Larsen Variation | Bronstein Larsen",
        "Gurgenidze System | Gurgenidze",
        "Averbakh Variation | Averbakh",
        "Sämisch Variation | Samisch | Saemisch",
        "Petrosian Variation | Petrosian System | Petrosian",
        "Rapport-Jobava System",
        "Burn Variation | Burn",
        "McCutcheon Variation | McCutcheon | MacCutcheon",
        "Milner-Barry Gambit | Milner Barry",
        "Falkbeer Countergambit | Falkbeer",
        "Tennison Gambit | Tennison",
        "Velimirović Attack | Velimirovic",
        "Polugaevsky Variation | Polugaevsky",
        "Kramnik Variation | Kramnik",
        "Jerome Gambit | Jerome",
        "Stafford Gambit | Stafford",
        "Robatsch Defense | Robatsch",
        "Ufimtsev Defense | Ufimtsev",
        "Chebanenko Slav | Chebanenko",
        "Paulsen Variation | Paulsen",
        "Geller Gambit | Geller",
        "Romanishin Variation | Romanishin",
        "Levenfish Attack | Levenfish",
      ],
    },
    rejects: [
      "Sicilian Defense",
      "Sicilian",
      "French Defense",
      "Italian Game",
      "English Opening",
      "Scotch Game",
    ],
  }),
  q({
    id: "caro-kann-variations",
    family: "variations",
    prompt: "Name a variation of the Caro-Kann Defense.",
    difficulty: 4,
    openings: {
      source: {
        kind: "variations",
        family: "Caro-Kann Defense",
        shortNames: ["Caro-Kann", "Caro"],
      },
      rest: "queen",
    },
    tiers: {
      king: ["Hillbilly Attack"],
      pawn: ["Advance Variation | Advance"],
      knight: [
        "Exchange Variation | Exchange",
        "Classical Variation | Classical | Capablanca Variation",
      ],
      bishop: [
        "Panov Attack | Panov | Panov-Botvinnik Attack | Panov-Botvinnik | Accelerated Panov Attack",
        "Two Knights Attack | Two Knights | Two Knights Variation",
      ],
      rook: [
        "Fantasy Variation | Maróczy Variation | Fantasy | Maroczy | Tartakower Fantasy Variation",
        "Karpov Variation | Smyslov Variation | Modern Variation | Karpov | Smyslov",
        "Tartakower Variation | Tartakower",
        "Bronstein-Larsen Variation | Bronstein Larsen",
      ],
      queen: [
        "Short Variation | Short System",
        "Tal Variation",
        "Botvinnik-Carls Defense | Botvinnik Carls",
        "Van der Wiel Attack",
      ],
    },
  }),
  q({
    id: "openings-e4-e5",
    family: "begins-with",
    prompt: "Name an opening that begins with 1. e4 e5.",
    difficulty: 2,
    openings: { source: { kind: "families", prefix: "1. e4 e5" }, rest: "queen" },
    tiers: {
      king: ["Napoleon Attack | Napoleon Opening | Napoleon"],
      pawn: [
        "Ruy Lopez | Spanish | Spanish Opening | Spanish Game",
        "Italian Game | Giuoco Piano | Italian",
      ],
      knight: ["King's Gambit", "Scotch Game"],
      bishop: [
        "Vienna Game | Vienna Gambit",
        "Petrov's Defense | Petroff | Petroff Defense | Petrov | Russian Game | Russian Defense",
        "Two Knights Defense | Two Knights",
        "Philidor Defense",
        "Four Knights Game",
        "Bishop's Opening",
      ],
      rook: [
        "Evans Gambit",
        "Fried Liver Attack | Fried Liver",
        "Danish Gambit | Nordic Gambit",
        "Center Game",
        "Ponziani Opening",
        "Three Knights Opening | Three Knights Game",
        "Bongcloud Attack | Bongcloud",
        "Scotch Gambit",
        "Latvian Gambit",
        "Stafford Gambit",
      ],
      queen: [
        "Elephant Gambit | Queen's Pawn Countergambit",
        "Hungarian Defense",
        "Damiano Defense | Damiano",
        "Halloween Gambit",
        "Traxler Counterattack | Traxler",
        "Göring Gambit | Goring Gambit",
        "Parham Attack | Wayward Queen Attack | Wayward Queen | Danvers Opening | Patzer Opening",
        "Belgrade Gambit",
        "Jerome Gambit",
        "Rousseau Gambit",
        "Alapin's Opening | Alapin Opening",
      ],
    },
    rejects: [
      "Sicilian Defense",
      "Sicilian",
      "French Defense",
      "Caro-Kann Defense",
      "Caro Kann",
      "Scandinavian Defense",
      "Pirc Defense",
      "Alekhine Defense",
    ],
  }),
];

// ---------------------------------------------------------------- built from one shared list

/** Best known first: "Name | alias @ first moves". The dataset adds everything else as queens. */
const KNOWN = list(`
Sicilian Defense @ 1. e4 c5
Queen's Gambit @ 1. d4 d5 2. c4
Italian Game | Giuoco Piano | Italian Opening @ 1. e4 e5 2. Nf3 Nc6 3. Bc4
Ruy Lopez | Spanish Game | Spanish Opening @ 1. e4 e5 2. Nf3 Nc6 3. Bb5
French Defense @ 1. e4 e6
King's Gambit @ 1. e4 e5 2. f4
London System @ 1. d4
Caro-Kann Defense | Caro Kann @ 1. e4 c6
King's Indian Defense | KID @ 1. d4 Nf6
English Opening @ 1. c4
Scandinavian Defense | Center Counter Defense @ 1. e4 d5
Vienna Game | Vienna Gambit | Vienna Opening @ 1. e4 e5 2. Nc3
Scotch Game | Scotch Gambit @ 1. e4 e5 2. Nf3 Nc6 3. d4
Fried Liver Attack | Fried Liver @ 1. e4 e5 2. Nf3 Nc6 3. Bc4
Dutch Defense @ 1. d4 f5
Bongcloud Attack | Bongcloud Opening @ 1. e4 e5 2. Ke2
Slav Defense @ 1. d4 d5 2. c4 c6
Nimzo-Indian Defense @ 1. d4 Nf6
Four Knights Game @ 1. e4 e5 2. Nf3 Nc6 3. Nc3
Petrov's Defense | Russian Game | Petroff Defense | Petrov Defense | Russian Defense @ 1. e4 e5 2. Nf3 Nf6
Pirc Defense @ 1. e4 d6
Catalan Opening @ 1. d4 Nf6
Evans Gambit | Evans @ 1. e4 e5 2. Nf3 Nc6 3. Bc4
Alekhine Defense | Alekhine's Defense @ 1. e4 Nf6
Philidor Defense @ 1. e4 e5 2. Nf3 d6
Grünfeld Defense @ 1. d4 Nf6
Réti Opening @ 1. Nf3
Stafford Gambit | Stafford @ 1. e4 e5 2. Nf3 Nf6
Bird Opening | Bird's Opening @ 1. f4
Grob Opening | Grob Attack | Grob's Attack @ 1. g4
Danish Gambit @ 1. e4 e5 2. d4
Smith-Morra Gambit | Morra Gambit | Smith-Morra @ 1. e4 c5
Queen's Indian Defense @ 1. d4 Nf6
Benoni Defense @ 1. d4 Nf6
Benko Gambit | Volga Gambit @ 1. d4 Nf6
Modern Defense @ 1. e4 g6
Queen's Gambit Declined | QGD @ 1. d4 d5 2. c4 e6
Queen's Gambit Accepted | QGA @ 1. d4 d5 2. c4 dxc4
Semi-Slav Defense @ 1. d4 d5 2. c4
Bishop's Opening @ 1. e4 e5 2. Bc4
King's Indian Attack | KIA @ 1. Nf3
Budapest Gambit | Budapest Defense @ 1. d4 Nf6
Englund Gambit @ 1. d4 e5
Colle System @ 1. d4 d5
Trompowsky Attack @ 1. d4 Nf6
Center Game | Centre Game @ 1. e4 e5 2. d4
Ponziani Opening @ 1. e4 e5 2. Nf3 Nc6 3. c3
Two Knights Defense | Two Knights @ 1. e4 e5 2. Nf3 Nc6 3. Bc4
Hippopotamus Defense | Hippo Defense @ 1. e4 g6
Sokolsky Opening | Polish Opening | Orangutan Opening | Sokolsky @ 1. b4
Nimzo-Larsen Attack | Larsen's Opening | Larsen Opening @ 1. b3
Latvian Gambit @ 1. e4 e5 2. Nf3 f5
Elephant Gambit @ 1. e4 e5 2. Nf3 d5
Blackmar-Diemer Gambit @ 1. d4 d5
Three Knights Opening | Three Knights Game @ 1. e4 e5 2. Nf3 Nc6 3. Nc3
Nimzowitsch Defense @ 1. e4 Nc6
Owen Defense | Owen's Defense @ 1. e4 b6
Wayward Queen Attack | Parham Attack | Patzer Opening @ 1. e4 e5 2. Qh5
Bogo-Indian Defense @ 1. d4 Nf6
Old Indian Defense @ 1. d4 Nf6
Torre Attack @ 1. d4 Nf6
Stonewall Attack @ 1. d4 d5
Jobava London System | Rapport-Jobava System @ 1. d4
Richter-Veresov Attack | Veresov Attack | Veresov Opening @ 1. d4 d5
Albin Countergambit | Albin @ 1. d4 d5 2. c4 e5
Tarrasch Defense @ 1. d4 d5 2. c4 e6
Chigorin Defense | Chigorin @ 1. d4 d5 2. c4 Nc6
Damiano Defense | Damiano @ 1. e4 e5 2. Nf3 f6
Halloween Gambit | Halloween @ 1. e4 e5 2. Nf3 Nc6 3. Nc3
Cow Opening | The Cow @ 1. e4
Jerome Gambit | Jerome @ 1. e4 e5 2. Nf3 Nc6 3. Bc4
Ware Opening | Meadow Hay Opening @ 1. a4
Barnes Opening @ 1. f3
Van Geet Opening | Dunst Opening @ 1. Nc3
Hungarian Opening | King's Fianchetto Opening | Benko's Opening @ 1. g3
Zukertort Opening @ 1. Nf3
Amar Opening | Paris Opening @ 1. Nh3
Sodium Attack | Durkin Opening @ 1. Na3
St. George Defense | Birmingham Defense @ 1. e4 a6
Saragossa Opening @ 1. c3
Mieses Opening @ 1. d3
Van't Kruijs Opening @ 1. e3
Anderssen's Opening @ 1. a3
Clemenz Opening @ 1. h3
Kádas Opening @ 1. h4
Borg Defense @ 1. e4 g5
Rat Defense @ 1. e4 d6
Pterodactyl Defense @ 1. e4 g6
`).map((line) => {
  const [names, moves] = line.split("@").map((s) => s.trim());
  return { names: names!.split("|").map((s) => s.trim()), moves: moves! };
});

type FromList = {
  id: string;
  family: string;
  prompt: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Keeps openings with a name that matches, listed under that name. */
  name?: RegExp;
  /** Keeps openings that start this way… */
  prefix?: string;
  /** …or that start in none of these ways. */
  not?: string[];
  /** Well-known variations and lines to rank among the openings. */
  also?: string;
  source?: OpeningSource;
  rejects?: string;
};

function fromList({ name, prefix, not, also, source, rejects, ...rest }: FromList): AuthoredText {
  const lines = KNOWN.filter(
    ({ moves }) => (!prefix || moves.startsWith(prefix)) && !not?.some((p) => moves.startsWith(p)),
  ).flatMap(({ names }) => {
    const first = name ? names.find((n) => name.test(n)) : names[0];
    return first ? [[first, ...names.filter((n) => n !== first)].join(" | ")] : [];
  });
  return q({
    ...rest,
    openings: {
      source: source ?? { kind: "families", prefix, not, name },
      rest: "queen",
    },
    tiers: rank([...lines.slice(0, 8), ...list(also ?? ""), ...lines.slice(8)]),
    rejects: list(rejects ?? ""),
  });
}

/** Openings that White chooses. They are never an answer to "a defense Black can play". */
const WHITE_OPENINGS = list(
  "Queen's Gambit; London System; Catalan Opening; Colle System; Trompowsky Attack; Blackmar-Diemer Gambit; Torre Attack; Stonewall Attack; Jobava London System; Rapport-Jobava System; Richter-Veresov Attack; Veresov Attack; Veresov Opening; Queen's Pawn Game; Amazon Attack; Basque Opening; Canard Opening; Paleface Attack; Rubinstein Opening; Yusupov-Rubinstein System; Smith-Morra Gambit; Smith-Morra; Morra Gambit",
);
/** Setups Black can play against any first move. White can play the Cow and the Bongcloud too. */
const BLACK_SETUPS =
  "Bongcloud Attack | Bongcloud | Bongcloud Defense; Cow Opening | Cow | The Cow | Cow Defense; Hedgehog System | Hedgehog | Hedgehog Defense";
const chosenByBlack = new RegExp(`^(?!(${WHITE_OPENINGS.join("|")})$)`, "i");

const starting = (letters: string) => new RegExp(`^[${letters}]`, "i");
const LETTERS: [letters: string, label: string][] = [
  ["ab", "A or B"],
  ["cd", "C or D"],
  ["efg", "E, F or G"],
  ["hijk", "H, I, J or K"],
  ["lmnop", "L, M, N, O or P"],
  ["qr", "Q or R"],
  ["s", "S"],
  ["tuvwxyz", "any letter from T to Z"],
];

const shared: AuthoredText[] = [
  ...LETTERS.map(([letters, label], i) =>
    fromList({
      id: `openings-letter-${letters[0]}`,
      family: "opening-letters",
      prompt: `Name a chess opening whose name starts with ${label}.`,
      difficulty: i === 7 ? 3 : 2,
      name: starting(letters),
    }),
  ),
  fromList({
    id: "openings-king-queen",
    family: "opening-names",
    prompt: "Name an opening with “King” or “Queen” in its name.",
    difficulty: 1,
    name: /\b(king|queen)('s)?\b/i,
  }),
  fromList({
    id: "openings-any",
    family: "anything",
    prompt: "Name a chess opening.",
    difficulty: 1,
    also: "King's Pawn Opening | King's Pawn Game | King's Pawn | e4; Queen's Pawn Opening | Queen's Pawn Game | Queen's Pawn | d4",
    source: { kind: "families" },
    rejects: "Castling; Checkmate; Scholar's Mate; Fool's Mate",
  }),
  fromList({
    id: "openings-attack-system",
    family: "opening-names",
    prompt: "Name an opening or variation with “Attack” or “System” in its name.",
    difficulty: 2,
    name: /\b(attack|system)$/i,
    source: { kind: "named", name: /\b(attack|system)$/i },
    also: "Yugoslav Attack; English Attack; Grand Prix Attack; Marshall Attack; Panov Attack | Panov-Botvinnik Attack; Austrian Attack; Four Pawns Attack; Max Lange Attack; Keres Attack; Barry Attack; Hedgehog System",
  }),
  fromList({
    id: "openings-defense",
    family: "opening-names",
    prompt: "Name an opening with “Defense” in its name.",
    difficulty: 1,
    name: /\bdefense$/i,
  }),
  fromList({
    id: "openings-game-opening",
    family: "opening-names",
    prompt: "Name an opening with “Game” or “Opening” in its name.",
    difficulty: 1,
    name: /\b(game|opening)$/i,
  }),
  fromList({
    id: "openings-indian",
    family: "opening-names",
    prompt: "Name an opening or variation with “Indian” in its name.",
    difficulty: 2,
    name: /\bindian\b/i,
    source: { kind: "named", name: /\bindian\b/i },
    also: "Neo-Indian Attack; East Indian Defense; Grünfeld Indian | Grunfeld Indian Defense; West Indian Defense; Anti-Nimzo-Indian",
  }),
  fromList({
    id: "gambits-e4",
    family: "gambits",
    prompt: "Name a gambit that begins with 1. e4.",
    difficulty: 1,
    name: /gambit$/i,
    prefix: "1. e4",
    source: { kind: "gambits", prefix: "1. e4" },
    also: "Wing Gambit; Göring Gambit; Milner-Barry Gambit; Marshall Gambit | Marshall Attack; Cochrane Gambit; Muzio Gambit; Blackburne Shilling Gambit; Traxler Counterattack | Traxler Gambit; Schliemann Gambit | Jaenisch Gambit; Fantasy Gambit; Portuguese Gambit; Icelandic Gambit; Tennison Gambit; Ponziani Gambit; Rousseau Gambit; Nakhmanson Gambit",
    rejects: "Queen's Gambit; Budapest Gambit; Benko Gambit; Englund Gambit",
  }),
  fromList({
    id: "gambits-d4",
    family: "gambits",
    prompt: "Name a gambit that does not begin with 1. e4.",
    difficulty: 1,
    name: /gambit$/i,
    not: ["1. e4"],
    source: { kind: "gambits", prefix: "1. (?!e4)" },
    also: "Staunton Gambit; Blumenfeld Gambit | Blumenfeld Countergambit; From's Gambit | From Gambit; Tennison Gambit; Geller Gambit; Marshall Gambit; Icelandic Gambit",
    rejects: "King's Gambit; Evans Gambit; Scotch Gambit; Danish Gambit; Smith-Morra Gambit",
  }),
  fromList({
    id: "gambits-a-j",
    family: "gambits",
    prompt: "Name a gambit whose name starts with any letter from A to J.",
    difficulty: 2,
    name: /^[a-j].*gambit$/i,
    source: { kind: "gambits", name: /^[a-j]/i },
    also: "Göring Gambit; Cochrane Gambit; Blackburne Shilling Gambit; Icelandic Gambit; From's Gambit | From Gambit; Allgaier Gambit",
  }),
  fromList({
    id: "gambits-k-z",
    family: "gambits",
    prompt: "Name a gambit whose name starts with any letter from K to Z.",
    difficulty: 1,
    name: /^[k-z].*gambit$/i,
    source: { kind: "gambits", name: /^[k-z]/i },
    also: "Marshall Gambit; Wing Gambit; Milner-Barry Gambit; Portuguese Gambit; Muzio Gambit; Staunton Gambit; Tennison Gambit; Schliemann Gambit",
  }),
  fromList({
    id: "defenses-to-e4",
    family: "defenses",
    prompt: "Name a defense Black can play against 1. e4, other than 1… e5.",
    difficulty: 1,
    prefix: "1. e4",
    not: ["1. e4 e5"],
    name: chosenByBlack,
    also: `Sicilian Najdorf | Najdorf; Sicilian Dragon | Dragon; Accelerated Dragon; ${BLACK_SETUPS}`,
    rejects: "Smith-Morra Gambit; Smith-Morra; Morra Gambit; London System; London",
  }),
  fromList({
    id: "defenses-to-d4",
    family: "defenses",
    prompt: "Name a defense Black can play against 1. d4.",
    difficulty: 1,
    prefix: "1. d4",
    name: chosenByBlack,
    also: `Modern Benoni; Leningrad Dutch; Stonewall Dutch; Old Benoni; Cambridge Springs; Hippopotamus Defense | Hippo | Hippo Defense; ${BLACK_SETUPS}`,
    rejects:
      "Sicilian Defense; French Defense; Caro-Kann Defense; Queen's Gambit; London System; London; Catalan Opening; Catalan; Colle System; Colle; Trompowsky Attack; Trompowsky; Blackmar-Diemer Gambit; Torre Attack; Torre; Stonewall Attack; Jobava London System; Veresov Attack; Queen's Pawn Game",
  }),
  fromList({
    id: "openings-knight-f3",
    family: "begins-with",
    prompt: "Name an opening that begins with 1. e4 e5 2. Nf3.",
    difficulty: 1,
    prefix: "1. e4 e5 2. Nf3",
    also: "Berlin Defense | Berlin; Marshall Attack; Traxler Counterattack",
  }),
  fromList({
    id: "openings-e5-not-nf3",
    family: "begins-with",
    prompt: "Name an opening where White does not play 2. Nf3 after 1. e4 e5.",
    difficulty: 2,
    prefix: "1. e4 e5",
    not: ["1. e4 e5 2. Nf3"],
    source: { kind: "families", prefix: "1. e4 e5", not: ["1. e4 e5 2. Nf3"] },
    also: "Portuguese Opening; Alapin Opening; Napoleon Attack | Napoleon Opening; Lopez Opening | MacLeod Attack",
  }),
  fromList({
    id: "openings-d4",
    family: "begins-with",
    prompt: "Name an opening that begins with 1. d4.",
    difficulty: 1,
    prefix: "1. d4",
    rejects: "Sicilian Defense; Ruy Lopez; Italian Game; King's Gambit",
  }),
  q({
    id: "openings-d4-systems",
    family: "begins-with",
    prompt: "Name an opening for White that begins with 1. d4.",
    difficulty: 2,
    tiers: rank(
      list(
        "Queen's Gambit; London System | London; Catalan Opening | Catalan; Colle System | Colle; Trompowsky Attack | Trompowsky | Tromp; Jobava London | Jobava London System | Rapport-Jobava System; Blackmar-Diemer Gambit | BDG | Blackmar Gambit; Stonewall Attack | Stonewall; Torre Attack | Torre; Richter-Veresov Attack | Veresov | Veresov Attack; Barry Attack; Colle-Zukertort | Zukertort System; King's Indian Attack; Queen's Pawn Game | Queen's Pawn Opening | Queens Pawn; Pseudo-Trompowsky | Levitsky Attack | Hodgson Attack; Staunton Gambit; Four Pawns Attack; Sämisch Variation | Samisch; Exchange Variation; Fianchetto Variation; Mason Attack | Mason Variation; Raphael Variation; Neo-London | Neo-London System",
      ),
    ),
    rejects: ["Sicilian Defense", "Ruy Lopez", "Italian Game", "King's Gambit"],
  }),
  q({
    id: "anti-sicilians",
    family: "variations",
    prompt: "Name a variation White can play against the Sicilian Defense.",
    difficulty: 3,
    tiers: rank(
      list(
        "Open Sicilian | Open | 2. Nf3 | Nf3; Smith-Morra Gambit | Morra Gambit | Smith Morra | Morra; Alapin Variation | Alapin | c3 Sicilian | 2. c3 | c3; Closed Sicilian | Closed | 2. Nc3 | Nc3; Grand Prix Attack | Grand Prix | f4; Rossolimo Variation | Rossolimo | Rossolimo Attack | Bb5; Wing Gambit | b4; Yugoslav Attack; English Attack; Moscow Variation | Moscow; Bowdler Attack | Bowdler | Bc4; Maróczy Bind | Maroczy; King's Indian Attack | KIA; Snyder Variation | b3 | b3 Sicilian; Keres Attack; Canal Attack | Canal; Mengarini Variation | a3; Hungarian Variation | Chekhover Variation | Chekhover; McDonnell Attack; Staunton-Cochrane Variation | c4; Levitsky Attack; Velimirović Attack | Velimirovic; Sozin Attack | Sozin | Fischer-Sozin; Richter-Rauzer Attack | Richter-Rauzer; Kopec System | Kopec; Magnus Smith Trap; Chameleon Variation | Chameleon",
      ),
    ),
  }),
  q({
    id: "openings-animals",
    family: "named-after",
    prompt: "Name an opening or variation with an animal in its name.",
    difficulty: 3,
    tiers: rank(
      list(
        "Dragon | Sicilian Dragon | Dragon Variation | Accelerated Dragon; Elephant Gambit | Elephant; Hippopotamus Defense | Hippopotamus | Hippo; Orangutan Opening | Orangutan | Polish Opening | Monkey; Bird Opening | Bird's Opening | Bird; Cow Opening | The Cow | Cow; Hedgehog | Hedgehog System | Hedgehog Defense; Lion Defense | Lion | Black Lion | Lion's Jaw; Rat Defense | Rat; Monkey's Bum | Monkeys Bum Attack; Pterodactyl Defense | Pterodactyl; Crab Opening | Crab; Vulture Defense | Vulture; Kangaroo Defense | Kangaroo; Snake Benoni | Snake Variation | Snake; Duck | Canard Opening | Canard; Lemming Defense | Lemming; Fried Fox Defense | Fried Fox | Fox | Hammerschlag; Dragondorf | Dragodorf; Creepy Crawly Formation | Creepy Crawly; Tiger | Tiger Modern | Tiger's Modern; Raptor Variation | Raptor; Penguin Variation | Penguin; Porcupine Variation | Porcupine",
      ),
    ),
  }),
  q({
    id: "openings-nationality",
    family: "named-after",
    prompt: "Name a nationality or country that appears in an opening’s name.",
    difficulty: 1,
    tiers: rank(
      list(
        "French | France | French Defense; Italian | Italy | Italian Game; English | England | English Opening; Spanish | Spain | Spanish Game; Indian | India | King's Indian | Queen's Indian | Nimzo-Indian; Scotch | Scottish | Scotland | Scotch Game; Dutch | Netherlands | Holland | Dutch Defense; Scandinavian | Scandinavia | Scandinavian Defense; Russian | Russia | Russian Game; Sicilian | Sicily | Sicilian Defense; Danish | Denmark | Danish Gambit; Polish | Poland | Polish Opening; Hungarian | Hungary | Hungarian Opening; Latvian | Latvia | Latvian Gambit; Slav | Slavic | Slav Defense; Catalan | Catalonia | Catalan Opening; Portuguese | Portugal | Portuguese Opening; Yugoslav | Yugoslavia | Yugoslav Attack; Austrian | Austria | Austrian Attack; Icelandic | Iceland | Icelandic Gambit; Czech | Czechia | Czech Benoni | Czech Defense; Mexican | Mexico | Mexican Defense; Norwegian | Norway | Norwegian Defense; Swedish | Sweden | Swedish Variation; German | Germany; Argentine | Argentina | Argentine Variation; American | America | USA; Australian | Australia | Australian Defense; Basque | Basque Opening; Bulgarian | Bulgaria | Bulgarian Variation; Irish | Ireland | Irish Gambit; Ukrainian | Ukraine | Ukrainian Defense; Chinese | China | Chinese Variation; Zaire | Zaire Defense",
      ),
    ),
  }),
  q({
    id: "openings-champions",
    family: "named-after",
    prompt: "Name a World Chess Champion with an opening or variation named after them.",
    difficulty: 2,
    people: true,
    tiers: rank(
      list(
        "Bobby Fischer; Alexander Alekhine; Magnus Carlsen | Magnus; Garry Kasparov; José Raúl Capablanca; Wilhelm Steinitz; Emanuel Lasker; Mikhail Tal; Mikhail Botvinnik; Anatoly Karpov; Tigran Petrosian; Vasily Smyslov; Boris Spassky; Vladimir Kramnik; Viswanathan Anand; Max Euwe; Veselin Topalov",
      ),
    ),
    rejects: ["Sicilian", "Najdorf", "Miguel Najdorf", "Nimzowitsch", "Philidor", "Morphy"],
  }),
  fromList({
    id: "queens-gambit-variations",
    family: "variations",
    prompt: "Name a variation of the Queen’s Gambit.",
    difficulty: 2,
    prefix: "none",
    source: {
      kind: "variations",
      family: [
        "Queen's Gambit Declined",
        "Queen's Gambit Accepted",
        "Slav Defense",
        "Semi-Slav Defense",
        "Tarrasch Defense",
      ],
      shortNames: ["Queen's Gambit", "QGD", "QGA"],
    },
    also: "Accepted | Queen's Gambit Accepted | QGA; Declined | Queen's Gambit Declined | QGD; Slav Defense | Slav; Exchange Variation | Exchange; Semi-Slav Defense | Semi-Slav; Albin Countergambit | Albin; Tarrasch Defense | Tarrasch; Orthodox Defense | Orthodox; Cambridge Springs Defense | Cambridge Springs; Chigorin Defense | Chigorin; Lasker Defense | Lasker; Tartakower Defense | Tartakower; Meran Variation | Meran; Marshall Gambit; Ragozin Defense | Ragozin; Vienna Variation | Vienna; Baltic Defense | Baltic; Austrian Defense",
  }),
  fromList({
    id: "italian-variations",
    family: "variations",
    prompt: "Name a variation of the Italian Game.",
    difficulty: 3,
    prefix: "none",
    source: { kind: "variations", family: "Italian Game", shortNames: ["Italian"] },
    also: "Fried Liver Attack | Fried Liver; Giuoco Piano | Quiet Game; Two Knights Defense | Two Knights; Evans Gambit | Evans; Giuoco Pianissimo | Pianissimo; Traxler Counterattack | Traxler | Wilkes-Barre; Scholar's Mate; Knight Attack; Jerome Gambit | Jerome; Légal Trap | Legal Trap | Legal's Mate; Blackburne Shilling Gambit | Shilling Gambit; Max Lange Attack | Max Lange; Greco Gambit | Greco; Deutz Gambit; Polerio Defense | Polerio; Fritz Variation | Fritz; Lolli Attack | Lolli; Hungarian Defense; Rousseau Gambit; Center Attack",
  }),
  fromList({
    id: "kings-gambit-vienna-variations",
    family: "variations",
    prompt: "Name a variation of the King’s Gambit, the Scotch Game or the Vienna Game.",
    difficulty: 3,
    prefix: "none",
    source: {
      kind: "variations",
      family: [
        "King's Gambit Accepted",
        "King's Gambit Declined",
        "Vienna Game",
        "Vienna Gambit",
        "Scotch Game",
      ],
      shortNames: ["King's Gambit", "Scotch", "Vienna"],
    },
    also: "Accepted | King's Gambit Accepted; Declined | King's Gambit Declined; Scotch Gambit; Vienna Gambit; Falkbeer Countergambit | Falkbeer; Muzio Gambit | Muzio; Classical Variation | Classical; Fischer Defense | Fischer; Kieseritzky Gambit | Kieseritzky; Göring Gambit | Goring; Frankenstein-Dracula Variation | Frankenstein-Dracula | Frankenstein | Dracula; Allgaier Gambit | Allgaier; Bishop's Gambit; Modern Defense | Modern; Schmidt Variation | Schmidt; Mieses Variation | Mieses; Stanley Variation | Stanley; Steinitz Variation | Steinitz; Cunningham Defense | Cunningham; Philidor Gambit",
  }),
];

export const openings: AuthoredText[] = [...handPicked, ...shared];
