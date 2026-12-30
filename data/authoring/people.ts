import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeAnswer } from "../../lib/validation/normalize";
import {
  FAME,
  from,
  grandmaster,
  initial,
  people,
  type PeopleQuestion,
  type Player,
} from "./players";

const ratings = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "../fixtures/peak-ratings.json"), "utf8"),
) as { players: [name: string, peak: number][] };
const peak = new Map(ratings.players.map(([name, rating]) => [normalizeAnswer(name), rating]));
const rated = (min: number) => (p: Player) => (peak.get(normalizeAnswer(p.name)) ?? 0) >= min;

const SOVIET_CHAMPIONS =
  "Garry Kasparov; Anatoly Karpov; Mikhail Tal; Boris Spassky; Vladimir Kramnik; Alexander Alekhine; Mikhail Botvinnik; Tigran Petrosian; Vasily Smyslov; Alexander Khalifman";
const OTHER_CHAMPIONS =
  "Magnus Carlsen; Bobby Fischer; Gukesh Dommaraju; Viswanathan Anand; Ding Liren; Javokhir Sindarov; José Raúl Capablanca; Emanuel Lasker; Wilhelm Steinitz; Max Euwe; Veselin Topalov; Ruslan Ponomariov; Rustam Kasimdzhanov";
const WOMEN_CHAMPIONS =
  "Hou Yifan; Ju Wenjun; Alexandra Kosteniuk; Susan Polgar; Vera Menchik; Nona Gaprindashvili; Maia Chiburdanidze; Mariya Muzychuk; Tan Zhongyi; Xie Jun; Anna Ushenina; Antoaneta Stefanova; Zhu Chen; Xu Yuhua; Lyudmila Rudenko; Elisaveta Bykova; Olga Rubtsova";

const champions: Omit<PeopleQuestion, "family">[] = [
  {
    id: "world-champions",
    prompt: "Name a World Chess Champion.",
    difficulty: 1,
    names: `${SOVIET_CHAMPIONS}; ${OTHER_CHAMPIONS}`,
  },
  {
    id: "champions-soviet",
    prompt: "Name a World Chess Champion from Russia or the Soviet Union.",
    difficulty: 2,
    names: SOVIET_CHAMPIONS,
  },
  {
    id: "champions-elsewhere",
    prompt: "Name a World Chess Champion who was not from Russia or the Soviet Union.",
    difficulty: 2,
    names: OTHER_CHAMPIONS,
  },
  {
    id: "champions-since-2000",
    prompt: "Name someone who has been World Chess Champion since 2000.",
    difficulty: 2,
    names:
      "Magnus Carlsen; Garry Kasparov; Gukesh Dommaraju; Viswanathan Anand; Ding Liren; Vladimir Kramnik; Javokhir Sindarov; Veselin Topalov; Ruslan Ponomariov; Rustam Kasimdzhanov; Alexander Khalifman",
  },
  {
    id: "champions-before-1980",
    prompt: "Name someone who became World Chess Champion before 1980.",
    difficulty: 2,
    names:
      "Bobby Fischer; Anatoly Karpov; Mikhail Tal; Boris Spassky; José Raúl Capablanca; Emanuel Lasker; Alexander Alekhine; Mikhail Botvinnik; Wilhelm Steinitz; Tigran Petrosian; Max Euwe; Vasily Smyslov",
  },
  {
    id: "title-match-losers",
    prompt: "Name a player who has lost a World Championship match.",
    difficulty: 3,
    names:
      "Garry Kasparov; Viswanathan Anand; Anatoly Karpov; Fabiano Caruana; Ian Nepomniachtchi; Gukesh Dommaraju; Ding Liren; Boris Spassky; Mikhail Tal; José Raúl Capablanca; Emanuel Lasker; Alexander Alekhine; Mikhail Botvinnik; Wilhelm Steinitz; Vladimir Kramnik; Sergey Karjakin; Tigran Petrosian; Max Euwe; Vasily Smyslov; Viktor Korchnoi; Veselin Topalov; Nigel Short; Boris Gelfand; Peter Leko; Gata Kamsky; Jan Timman; Michael Adams; Alexei Shirov; Vasyl Ivanchuk; Siegbert Tarrasch; Frank Marshall; Mikhail Chigorin; Johannes Zukertort; Isidor Gunsberg; Dawid Janowski; Efim Bogoljubow",
  },
  {
    id: "title-match-players",
    prompt: "Name someone who has played in a World Championship match since 2000.",
    difficulty: 2,
    names:
      "Magnus Carlsen; Garry Kasparov; Gukesh Dommaraju; Viswanathan Anand; Fabiano Caruana; Ding Liren; Ian Nepomniachtchi; Vladimir Kramnik; Javokhir Sindarov; Sergey Karjakin; Veselin Topalov; Boris Gelfand; Peter Leko; Alexei Shirov; Vasyl Ivanchuk; Ruslan Ponomariov; Rustam Kasimdzhanov; Michael Adams",
  },
];

/** Prompt and countries. Small chess nations share a question; the big ones stand alone. */
const REGIONS: [
  id: string,
  prompt: string,
  difficulty: 1 | 2 | 3,
  countries: string[],
  also?: string,
][] = [
  ["usa", "Name a grandmaster from the United States.", 1, ["United States"]],
  ["india", "Name a grandmaster from India.", 1, ["India"]],
  ["russia", "Name a grandmaster from Russia or the Soviet Union.", 1, ["Russia", "Soviet Union"]],
  [
    "nordic",
    "Name a grandmaster from Norway, Sweden, Denmark, Finland or Iceland.",
    1,
    ["Norway", "Sweden", "Denmark", "Finland", "Iceland", "Faroe Islands"],
  ],
  ["china", "Name a grandmaster from China.", 2, ["China"]],
  [
    "british-isles",
    "Name a grandmaster from the UK or Ireland.",
    3,
    ["England", "Scotland", "Wales", "Ireland", "United Kingdom"],
  ],
  [
    "france-low-countries",
    "Name a grandmaster from France, Belgium or the Netherlands.",
    2,
    ["France", "Belgium", "Netherlands", "Luxembourg", "Monaco"],
  ],
  [
    "german-speaking",
    "Name a grandmaster from Germany, Austria or Switzerland.",
    3,
    ["Germany", "Austria", "Switzerland"],
  ],
  [
    "central-europe",
    "Name a grandmaster from Hungary, Poland, Czechia or Slovakia.",
    2,
    ["Hungary", "Poland", "Czech Republic", "Slovakia", "Czechoslovakia"],
  ],
  [
    "southern-europe",
    "Name a grandmaster from Spain, Italy, Portugal or Greece.",
    3,
    ["Spain", "Italy", "Portugal", "Greece", "Andorra"],
  ],
  [
    "ukraine-baltics",
    "Name a grandmaster from Ukraine, Belarus or the Baltic states.",
    3,
    ["Ukraine", "Belarus", "Latvia", "Lithuania", "Estonia"],
    "Mikhail Tal",
  ],
  [
    "caucasus",
    "Name a grandmaster from Armenia, Azerbaijan or Georgia.",
    3,
    ["Armenia", "Azerbaijan", "Georgia"],
    "Garry Kasparov; Tigran Petrosian; Nona Gaprindashvili; Maia Chiburdanidze",
  ],
  [
    "central-asia",
    "Name a grandmaster from Uzbekistan, Kazakhstan or their neighbors.",
    3,
    ["Uzbekistan", "Kazakhstan", "Turkmenistan", "Kyrgyzstan", "Tajikistan", "Mongolia"],
  ],
  [
    "balkans",
    "Name a grandmaster from Bulgaria, Romania or the former Yugoslavia.",
    3,
    [
      "Bulgaria",
      "Romania",
      "Yugoslavia",
      "Serbia",
      "Croatia",
      "Slovenia",
      "Bosnia and Herzegovina",
      "Montenegro",
      "North Macedonia",
      "Kosovo",
      "Moldova",
      "Albania",
    ],
  ],
  [
    "middle-east-africa",
    "Name a grandmaster from the Middle East or Africa.",
    3,
    [
      "Iran",
      "Israel",
      "Turkey",
      "Egypt",
      "Algeria",
      "Tunisia",
      "Morocco",
      "Qatar",
      "United Arab Emirates",
      "Jordan",
      "Palestine",
      "Zambia",
      "South Africa",
      "Senegal",
      "Iraq",
      "Lebanon",
      "Syria",
    ],
  ],
];

const countries: Omit<PeopleQuestion, "family">[] = [
  ...REGIONS.map(([id, prompt, difficulty, list, also]) => ({
    id: `gm-${id}`,
    prompt,
    difficulty,
    where: (p: Player) => grandmaster(p) && from(...list)(p),
    names: also,
  })),
  {
    id: "gm-asia",
    prompt: "Name a grandmaster from anywhere in Asia.",
    difficulty: 1,
    where: (p) =>
      grandmaster(p) &&
      from(
        ..."India;China;Uzbekistan;Kazakhstan;Iran;Vietnam;Philippines;Indonesia;Singapore;Malaysia;Mongolia;Bangladesh;Pakistan;Turkmenistan;Kyrgyzstan;Tajikistan;Israel;Turkey;Armenia;Azerbaijan;Georgia;Myanmar;Qatar;Jordan;United Arab Emirates;Japan;South Korea;Taiwan;Sri Lanka;Thailand".split(
          ";",
        ),
      )(p),
  },
  {
    id: "players-latin-america",
    prompt: "Name a chess player from Latin America or the Caribbean.",
    difficulty: 3,
    names: "José Raúl Capablanca; Miguel Najdorf",
    where: from(
      "Cuba",
      "Argentina",
      "Brazil",
      "Mexico",
      "Peru",
      "Colombia",
      "Chile",
      "Venezuela",
      "Paraguay",
      "Uruguay",
      "Ecuador",
      "Bolivia",
      "Costa Rica",
      "Dominican Republic",
      "Guatemala",
      "El Salvador",
      "Puerto Rico",
    ),
  },
  {
    id: "players-se-asia-pacific",
    prompt: "Name a chess player from Southeast Asia, Australia or New Zealand.",
    difficulty: 4,
    where: from(
      "Philippines",
      "Vietnam",
      "Indonesia",
      "Singapore",
      "Malaysia",
      "Myanmar",
      "Thailand",
      "Australia",
      "New Zealand",
    ),
  },
  {
    id: "players-europe-west",
    prompt: "Name a chess player from anywhere in Western Europe.",
    difficulty: 1,
    not: "José Raúl Capablanca",
    where: from(
      "Norway",
      "Sweden",
      "Denmark",
      "Finland",
      "Iceland",
      "England",
      "Scotland",
      "Wales",
      "Ireland",
      "France",
      "Belgium",
      "Netherlands",
      "Germany",
      "Austria",
      "Switzerland",
      "Spain",
      "Italy",
      "Portugal",
    ),
  },
];

const ratingQuestions: Omit<PeopleQuestion, "family">[] = [
  {
    id: "club-2800",
    prompt: "Name a player who has been rated 2800 or higher.",
    difficulty: 1,
    where: rated(2800),
  },
  {
    id: "club-2750",
    prompt: "Name a player who has been rated 2750 or higher.",
    difficulty: 2,
    where: rated(2750),
  },
  {
    id: "club-2700",
    prompt: "Name a player who has been rated 2700 or higher.",
    difficulty: 1,
    where: rated(2700),
  },
  {
    id: "number-one",
    prompt: "Name a player who has been ranked number one in classical chess, open or women’s.",
    difficulty: 2,
    names:
      "Magnus Carlsen; Garry Kasparov; Bobby Fischer; Viswanathan Anand; Anatoly Karpov; Vladimir Kramnik; Veselin Topalov; Judit Polgár; Hou Yifan; Susan Polgar; Maia Chiburdanidze; Nona Gaprindashvili; Pia Cramling",
  },
  {
    id: "club-2700-asia",
    prompt: "Name a player from Asia who has been rated 2700 or higher.",
    difficulty: 2,
    where: (p) =>
      rated(2700)(p) &&
      from(
        "India",
        "China",
        "Uzbekistan",
        "Vietnam",
        "Philippines",
        "Iran",
        "Turkey",
        "Kazakhstan",
      )(p),
  },
];

const woman = (p: Player) => p.woman;
const women: Omit<PeopleQuestion, "family">[] = [
  {
    id: "women-players",
    prompt: "Name a female chess player.",
    difficulty: 1,
    where: woman,
    also: "Andrea Botez; Dina Belenkaya | Dina",
  },
  {
    id: "women-champions",
    prompt: "Name a Women’s World Chess Champion.",
    difficulty: 3,
    names: WOMEN_CHAMPIONS,
  },
  {
    id: "women-grandmasters",
    prompt: "Name a woman who has earned the full grandmaster title.",
    difficulty: 2,
    where: (p) => woman(p) && grandmaster(p),
  },
  {
    id: "women-asia",
    prompt: "Name a female chess player from India, China or elsewhere in Asia.",
    difficulty: 2,
    where: (p) =>
      woman(p) &&
      from(
        "India",
        "China",
        "Kazakhstan",
        "Uzbekistan",
        "Vietnam",
        "Iran",
        "Mongolia",
        "Indonesia",
        "Philippines",
        "Singapore",
      )(p),
  },
  {
    id: "women-americas-west",
    prompt: "Name a female chess player from the Americas or Western Europe.",
    difficulty: 2,
    where: (p) =>
      woman(p) &&
      from(
        "United States",
        "Canada",
        "Mexico",
        "Cuba",
        "Argentina",
        "Brazil",
        "Peru",
        "Colombia",
        "England",
        "Scotland",
        "Wales",
        "Ireland",
        "France",
        "Germany",
        "Netherlands",
        "Belgium",
        "Sweden",
        "Norway",
        "Denmark",
        "Iceland",
        "Spain",
        "Italy",
        "Austria",
        "Switzerland",
      )(p),
    also: "Andrea Botez",
  },
  {
    id: "women-east-europe",
    prompt:
      "Name a female chess player from Russia, Ukraine, Georgia or anywhere in Eastern Europe.",
    difficulty: 3,
    where: (p) =>
      woman(p) &&
      from(
        "Russia",
        "Soviet Union",
        "Ukraine",
        "Georgia",
        "Hungary",
        "Poland",
        "Bulgaria",
        "Romania",
        "Serbia",
        "Croatia",
        "Slovenia",
        "Latvia",
        "Lithuania",
        "Estonia",
        "Belarus",
        "Armenia",
        "Azerbaijan",
        "Czech Republic",
        "Slovakia",
        "Moldova",
        "Yugoslavia",
      )(p),
    also: "Dina Belenkaya | Dina",
  },
  {
    id: "women-born-since-1990",
    prompt: "Name a female chess player born in 1990 or later.",
    difficulty: 2,
    where: (p) => woman(p) && p.bornYear >= 1990,
    also: "Andrea Botez; Dina Belenkaya | Dina",
  },
  {
    id: "women-world-titles",
    prompt: "Name a woman who has won a world title in classical, rapid or blitz chess.",
    difficulty: 3,
    names: `${WOMEN_CHAMPIONS}; Koneru Humpy; Kateryna Lagno; Anna Muzychuk; Anastasia Bodnaruk; Aleksandra Goryachkina; Bibisara Assaubayeva; Valentina Gunina; Nana Dzagnidze`,
  },
];

const TATA =
  "Nicolaas Cortlever; Max Euwe; Arthur Wijnans; Theo van Scheltinga; Albéric O'Kelly de Galway; Lodewijk Prins; Savielly Tartakower; Jan Hein Donner; Hermann Pilnik; Nicolas Rossolimo; Hans Bouwmeester; Vasja Pirc; Borislav Milić; Gideon Ståhlberg; Aleksandar Matanović; Friðrik Ólafsson; Bent Larsen; Tigran Petrosian; Borislav Ivkov; Petar Trifunović; Paul Keres; Iivo Nei; Lajos Portisch; Efim Geller; Lev Polugaevsky; Boris Spassky; Viktor Korchnoi; Mikhail Botvinnik; Mark Taimanov; Mikhail Tal; Walter Browne; Ljubomir Ljubojević; Gennadi Sosonko; Yasser Seirawan; Jan Timman; John Nunn; Yuri Balashov; Ulf Andersson; Alexander Beliavsky; Nigel Short; Anatoly Karpov; Viswanathan Anand; Gyula Sax; Zoltán Ribli; Predrag Nikolić; Valery Salov; Boris Gelfand; Alexey Dreev; Vasyl Ivanchuk; Vladimir Kramnik; Garry Kasparov; Evgeny Bareev; Peter Leko; Veselin Topalov; Levon Aronian; Teimour Radjabov; Magnus Carlsen; Sergey Karjakin; Hikaru Nakamura; Wesley So; Fabiano Caruana; Jorden van Foreest; Anish Giri; Wei Yi; R Praggnanandhaa; Nodirbek Abdusattorov";
const RAPID =
  "Magnus Carlsen; Viswanathan Anand; Garry Kasparov; Levon Aronian; Vasyl Ivanchuk; Sergey Karjakin; Shakhriyar Mamedyarov; Daniil Dubov; Nodirbek Abdusattorov; Volodar Murzin";
const BLITZ =
  "Magnus Carlsen; Alexander Grischuk; Vasyl Ivanchuk; Leinier Domínguez; Levon Aronian; Lê Quang Liêm; Sergey Karjakin; Maxime Vachier-Lagrave; Ian Nepomniachtchi; Viswanathan Anand; Mikhail Tal";

const events: Omit<PeopleQuestion, "family">[] = [
  {
    id: "won-candidates",
    prompt: "Name a player who has won the Candidates Tournament.",
    difficulty: 2,
    names:
      "Magnus Carlsen; Bobby Fischer; Garry Kasparov; Gukesh Dommaraju; Fabiano Caruana; Ian Nepomniachtchi; Javokhir Sindarov; Viswanathan Anand; Anatoly Karpov; Mikhail Tal; Boris Spassky; Sergey Karjakin; Tigran Petrosian; Vasily Smyslov; Viktor Korchnoi; Nigel Short; Boris Gelfand; Veselin Topalov; Peter Leko; Gata Kamsky; Alexei Shirov; David Bronstein; Isaac Boleslavsky",
  },
  {
    id: "won-world-cup",
    prompt: "Name a player who has finished in the top three of a FIDE World Cup since 2005.",
    difficulty: 2,
    names:
      "Magnus Carlsen; Fabiano Caruana; R Praggnanandhaa; Javokhir Sindarov; Ding Liren; Levon Aronian; Vladimir Kramnik; Sergey Karjakin; Wesley So; Anish Giri; Maxime Vachier-Lagrave; Vasyl Ivanchuk; Alexander Grischuk; Boris Gelfand; Peter Svidler; Teimour Radjabov; Jan-Krzysztof Duda; Gata Kamsky; Alexei Shirov; Ruslan Ponomariov; Wei Yi; Andrey Esipenko; Dmitry Andreikin; Evgeny Tomashevsky; Étienne Bacrot",
  },
  {
    id: "won-tata-steel",
    prompt: "Name a player who has won the Tata Steel tournament in Wijk aan Zee.",
    difficulty: 2,
    names: TATA,
  },
  {
    id: "won-norway-or-sinquefield",
    prompt: "Name a player who has won Norway Chess or the Sinquefield Cup.",
    difficulty: 2,
    names:
      "Magnus Carlsen; Hikaru Nakamura; Fabiano Caruana; Alireza Firouzja; R Praggnanandhaa; Wesley So; Ding Liren; Levon Aronian; Maxime Vachier-Lagrave; Veselin Topalov; Sergey Karjakin",
  },
  {
    id: "won-us-championship",
    prompt: "Name a player who has won the U.S. Championship.",
    difficulty: 2,
    names:
      "Bobby Fischer; Hikaru Nakamura; Fabiano Caruana; Wesley So; Samuel Reshevsky; Walter Browne; Larry Evans; Gata Kamsky; Yasser Seirawan; Alexander Shabalov; Lev Alburt; Joel Benjamin; Larry Christiansen; Nick de Firmian; Arnold Denker; Roman Dzindzichashvili; Boris Gulko; Lubomir Kavalek; Frank Marshall; Harry Nelson Pillsbury; Patrick Wolff; Alex Yermolinsky; Arthur Bisguier; Robert Byrne; Alexander Onischuk; Stuart Rachels; Sam Shankland; Yury Shulman; Michael Wilder",
    also: "Jackson Showalter; Albert Hodges; John Grefe; Herman Steiner; Alexander Ivanov; Samuel Lipschutz",
  },
  {
    id: "won-world-rapid",
    prompt: "Name a World Rapid Champion, open or women’s.",
    difficulty: 2,
    names: `${RAPID}; Anatoly Karpov; Alexei Shirov; Gata Kamsky; Ju Wenjun; Koneru Humpy; Susan Polgar; Antoaneta Stefanova; Kateryna Lagno; Anna Muzychuk; Alexandra Kosteniuk; Tan Zhongyi; Anastasia Bodnaruk; Aleksandra Goryachkina`,
  },
  {
    id: "won-world-blitz",
    prompt: "Name a World Blitz Champion, open or women’s.",
    difficulty: 2,
    names: `${BLITZ}; Bobby Fischer; Kateryna Lagno; Bibisara Assaubayeva; Anna Muzychuk; Valentina Gunina; Susan Polgar; Nana Dzagnidze; Ju Wenjun`,
  },
  {
    id: "blitz-medalists",
    prompt: "Name a player who has won a medal at the World Rapid or World Blitz Championship.",
    difficulty: 1,
    names: `${RAPID}; ${BLITZ}; Hikaru Nakamura; Fabiano Caruana; Alireza Firouzja; Vincent Keymer; Vladimir Fedoseev; Arjun Erigaisi; Vladislav Artemiev; Yu Yangyi; Jan-Krzysztof Duda; Vladimir Kramnik; Veselin Topalov; Teimour Radjabov; Peter Svidler; Ruslan Ponomariov; Haik M. Martirosyan; Gata Kamsky; Vugar Gashimov`,
  },
  {
    id: "won-world-junior",
    prompt: "Name a player who has won the World Junior Championship.",
    difficulty: 3,
    names:
      "Garry Kasparov; Viswanathan Anand; Anatoly Karpov; Boris Spassky; Levon Aronian; Maxime Vachier-Lagrave; Shakhriyar Mamedyarov; Pentala Harikrishna; Borislav Ivkov; Oscar Panno; William Lombardy; Florin Gheorghiu; Bojan Kurajica; Bruno Parma; Alexander Beliavsky; Tony Miles; Valery Chekhov; Artur Yusupov; Sergey Dolmatov; Yasser Seirawan; Andrei Sokolov; Kiril Georgiev; Curt Hansen; Maxim Dlugy; Joël Lautier; Ilya Gurevich; Vladimir Akopian; Emil Sutovsky; Tal Shaked; Darmen Sadvakasov; Lázaro Bruzón; Ahmed Adly; Abhijeet Gupta; Dmitry Andreikin; Dariusz Świercz; Alexander Ipatov; Yu Yangyi; Lu Shanglei; Mikhail Antipov; Jeffery Xiong; Aryan Tari; Parham Maghsoodloo; Zaven Andriasian; Péter Ács; Marc'Andria Maurizzi; Walter Arencibia; Julio Kaplan; Werner Hug; Pablo Zarnicki; Igor Miladinović; Roman Slobodjan",
    also: "Divya Deshmukh; Koneru Humpy; Aleksandra Goryachkina; Anna Muzychuk; Zhu Chen; Harika Dronavalli; Elisabeth Pähtz; Zhansaya Abdumalik; Polina Shuvalova; Nana Dzagnidze; Zhao Xue; Evgeny Shtembuliak; Abdulla Gadimbayli; Kazybek Nogerbek; Pranav V; Ethan Vaz; Carlos Bielicki; Mark Diesen; Ognjen Cvitan; Vasil Spasov; Helgi Grétarsson; Aleksandr Galkin",
  },
];

const LETTERS: [id: string, prompt: string, test: RegExp, difficulty: 1 | 2 | 3][] = [
  ["a", "A", /a/, 1],
  ["b", "B", /b/, 1],
  ["c", "C", /c/, 1],
  ["d-e", "D or E", /[de]/, 2],
  ["f", "F", /f/, 1],
  ["g-h", "G or H", /[gh]/, 2],
  ["i-j", "I or J", /[ij]/, 3],
  ["k", "K", /k/, 1],
  ["l", "L", /l/, 2],
  ["m", "M", /m/, 2],
  ["n-o", "N or O", /[no]/, 1],
  ["p", "P", /p/, 2],
  ["q-r", "Q or R", /[qr]/, 2],
  ["s", "S", /s/, 2],
  ["t-u", "T or U", /[tu]/, 2],
  ["v-z", "V, W, X, Y or Z", /[v-z]/, 3],
];
const letters: Omit<PeopleQuestion, "family">[] = LETTERS.map(([id, label, test, difficulty]) => ({
  id: `surname-${id}`,
  prompt: `Name a chess player whose surname starts with ${label}.`,
  difficulty,
  ...initial(test),
}));

/** The widest question there is. */
const anybody: Omit<PeopleQuestion, "family">[] = [
  {
    id: "chess-player",
    prompt: "Name a chess player.",
    difficulty: 1,
    where: () => true,
    // Streamers and other famous names that the snapshot leaves out.
    also: `${FAME.filter((line) => !line.startsWith("Philidor")).join("; ")}; Samay Raina | Samay; Witty Alien | WittyAlien | Volen Dyulgerov; agadmator | Antonio Radić; John Bartholomew; Stjepan Tomić | Hanging Pawns; Rey Enigma; Marc Esserman; Marcel Duchamp; Josh Waitzkin | Joshua Waitzkin; Bodhana Sivanandan; Danny Rensch | Daniel Rensch; Phiona Mutesi; James Canty | James Canty III; Beth Harmon`,
    alsoAt: 990,
  },
];

const PRODIGIES =
  "Magnus Carlsen; Bobby Fischer; Judit Polgár; Susan Polgar; Gukesh Dommaraju; R Praggnanandhaa; José Raúl Capablanca; Paul Morphy; Samuel Reshevsky; Hikaru Nakamura; Sergey Karjakin; Abhimanyu Mishra; Faustino Oro; Hou Yifan; Wei Yi; Alireza Firouzja; Javokhir Sindarov; Nodirbek Abdusattorov; Garry Kasparov; Boris Spassky; Yağız Kaan Erdoğmuş; Étienne Bacrot; Peter Leko; Ruslan Ponomariov; Bu Xiangzhi; Parimarjan Negi; Koneru Humpy; Vincent Keymer; Awonder Liang; Samuel Sevian; Richárd Rapport; Anish Giri; Fabiano Caruana; Viswanathan Anand; Henrique Mecking; Raunak Sadhwani";
const ages: Omit<PeopleQuestion, "family">[] = [
  {
    id: "prodigies",
    prompt: "Name a chess prodigy.",
    difficulty: 1,
    names: PRODIGIES,
    where: (p) => p.titleAge !== null && p.titleAge <= 15 && p.bornYear > 1930,
    also: "Bodhana Sivanandan; Roman Shogdzhiev; Ashwath Kaushik; Josh Waitzkin | Joshua Waitzkin; Leonid Ivanovic",
  },
  {
    id: "teenage-grandmasters",
    prompt: "Name a player who became a grandmaster as a teenager.",
    difficulty: 1,
    where: (p) => p.titleAge !== null && p.titleAge <= 19,
  },
  {
    id: "born-since-2000",
    prompt: "Name a grandmaster born in 2000 or later.",
    difficulty: 2,
    where: (p) => grandmaster(p) && p.bornYear >= 2000,
  },
  {
    id: "born-since-2005",
    prompt: "Name a grandmaster born in 2005 or later.",
    difficulty: 2,
    where: (p) => grandmaster(p) && p.bornYear >= 2005,
  },
  {
    id: "born-1990s",
    prompt: "Name a grandmaster born in the 1990s.",
    difficulty: 2,
    where: (p) => grandmaster(p) && p.bornYear >= 1990 && p.bornYear < 2000,
  },
  {
    id: "born-1970s-1980s",
    prompt: "Name a grandmaster born in the 1970s or 1980s.",
    difficulty: 2,
    where: (p) => grandmaster(p) && p.bornYear >= 1970 && p.bornYear < 1990,
  },
];

const before = (year: number) => (p: Player) => p.bornYear <= year - 17;
const eras: Omit<PeopleQuestion, "family">[] = [
  {
    id: "played-before-1900",
    prompt: "Name a chess player who was active before 1900.",
    difficulty: 2,
    where: before(1900),
    names: "José Raúl Capablanca",
  },
  {
    id: "played-before-1950",
    prompt: "Name a chess player who was active before 1950.",
    difficulty: 2,
    where: before(1950),
    names: "Bobby Fischer",
  },
  {
    id: "played-before-1975",
    prompt: "Name a chess player who was active before 1975.",
    difficulty: 1,
    where: before(1975),
  },
  {
    id: "played-before-1990",
    prompt: "Name a chess player who was active before 1990.",
    difficulty: 1,
    where: before(1990),
    names: "Judit Polgár; Sofia Polgar",
  },
  {
    id: "no-longer-alive",
    prompt: "Name a chess player who is no longer alive.",
    difficulty: 1,
    where: (p) => p.died !== null || p.bornYear < 1900,
  },
];

const group = (family: string, questions: Omit<PeopleQuestion, "family">[]) =>
  questions.map((q) => people({ family, ...q }));

export const peopleQuestions = [
  ...group("champions", champions),
  ...group("countries", countries),
  ...group("ratings", ratingQuestions),
  ...group("women", women),
  ...group("events", events),
  ...group("letters", letters),
  ...group("anything", anybody),
  ...group("ages", ages),
  ...group("eras", eras),
];
