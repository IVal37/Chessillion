import type { AuthoredText } from "./types";
import { list, rank } from "./rank";

type Q = {
  id: string;
  family: string;
  prompt: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Best known first. */
  answers: string;
  people?: true;
  exact?: true;
  rejects?: string;
};
const q = ({ answers, rejects, ...rest }: Q): AuthoredText => ({
  kind: "text",
  category: "trivia",
  ...rest,
  tiers: rank(list(answers)),
  rejects: list(rejects ?? ""),
});

// ---------------------------------------------------------------- streamers and video makers

const HIKARU = "Hikaru Nakamura | Hikaru | GMHikaru | GM Hikaru";
const LEVY = "Levy Rozman | GothamChess | Gotham Chess | Gotham | Levy";
const MAGNUS = "Magnus Carlsen | Magnus";
const ALEXANDRA = "Alexandra Botez | Alex Botez | BotezLive | Botez Live | Botez | Botez Sisters";
const ANDREA = "Andrea Botez";
const CRAMLING = "Anna Cramling";
const AGADMATOR = "agadmator | Antonio Radić | Antonio Radic | agadmators chess channel";
const DANYA = "Daniel Naroditsky | Danya | Danya Naroditsky | Naroditsky";
const ROSEN = "Eric Rosen | IMRosen | IM Rosen";
const CHESSBRAH = "Eric Hansen | Chessbrah | Chess Brah | chessbrahs";
const AMAN = "Aman Hambleton | Aman";
const FINEGOLD = "Ben Finegold | GM Ben Finegold";
const NEMO = "Qiyu Zhou | Nemo Zhou | Nemo | akaNemsko | Nemsko";
const DINA = "Dina Belenkaya | Dina";
const RUDOLF = "Anna Rudolf";
const NIEMANN = "Hans Niemann | Hans Moke Niemann";
const SAMAY = "Samay Raina | Samay";
const TANIA = "Tania Sachdev";
const SAGAR = "Sagar Shah | ChessBase India";
const FABI = "Fabiano Caruana | Fabi | C-Squared | C Squared";
const WILLIAMS = "Simon Williams | Ginger GM | GingerGM";
const HANGING = "Stjepan Tomić | Hanging Pawns | Stjepan Tomic";
const BARTHOLOMEW = "John Bartholomew | Fins";
const REY = "Rey Enigma";
const DIVIS = "Luis Fernández Siles | Divis | El Divis | Luison";
const CUENCA = "Pepe Cuenca | José Cuenca";
const SMIRNOV = "Igor Smirnov | Remote Chess Academy | GM Igor Smirnov";
const KING = "Daniel King | Danny King | PowerPlayChess | Power Play Chess";
const CHESSDOTCOM = "Chess.com | Chesscom";
const RENSCH = "Danny Rensch | Daniel Rensch";
const HESS = "Robert Hess";
const VIDIT = "Vidit Gujrathi | Vidit";
const GIRI = "Anish Giri | Anish";
const CHESSNETWORK = "ChessNetwork | Chess Network | Jerry | Jerry from ChessNetwork";
const LUDWIG = "Ludwig | Ludwig Ahgren";
const POKIMANE = "Pokimane | Imane Anys";
const TYLER1 = "Tyler1 | Tyler 1 | Loltyler1";
const XQC = "xQc | xQcOW | Felix Lengyel";
const CRITIKAL = "MoistCr1TiKaL | Moist Critikal | penguinz0 | Charlie White | Cr1TiKaL | Critikal";
const WITTY = "Witty Alien | WittyAlien | Volen Dyulgerov";
const OTHER_GMS =
  "Yasser Seirawan | Yaz; Maurice Ashley; Nihal Sarin; Niclas Huschenbeth; Jan Gustafsson; Krikor Mekhitarian | Krikor; Rafael Leitão | Rafael Leitao; Jesse Kraai; Irina Krush; Judit Polgár | Judit Polgar; Susan Polgar; Peter Svidler; Cristian Chirila; David Howell; Arjun Erigaisi; Gukesh Dommaraju | Gukesh; Sam Shankland; Alexandra Kosteniuk; R Praggnanandhaa | Pragg; Vladimir Kramnik; Alireza Firouzja; Ian Nepomniachtchi | Nepo; Levon Aronian; Aryan Tari; Jon Ludvig Hammer; Benjamin Bok; Andrew Tang | penguingim1; Raunak Sadhwani; Surya Shekhar Ganguly; Matthew Sadler; Arturs Neiksans; Sergey Shipov | Sergei Shipov; Elisabeth Pähtz | Elisabeth Paehtz";
const NOT_GMS =
  "thechesswebsite | The Chess Website | Kevin Butler; Chess Vibes | Nelson Lopez; Kostya Kavutskiy | ChessDojo | Chess Dojo; David Pruess; Jonathan Schrantz; James Canty | James Canty III; Jennifer Shahade; Saint Louis Chess Club | St Louis Chess Club; Kingscrusher | Tryfon Gavriel; Mato Jelic; Andras Toth; Alex Banzea; Fiona Steil-Antoni; Kevin Bordi | Blitzstream; The Big Greek | Georgios Souleidis; Raffael Chess | Rafael Santos; Yosha Iglesias; Jovanka Houska; Almira Skripchenko; Lula Roberts; Julien Song; Lawrence Trent; Coffee Chess | CoffeeChess; Chess Talk | Jeetendra Advani; Chessable; ChessBase; Robert Ramirez; Will Taylor";

/** From published rankings of chess channels, and from Chess.com's own list of streamers. */
const MORE_NOT_GMS =
  "Chess Simp | ChessSimp; Epic Chess | James Gardner; The Chess Nerd | Chess Nerd | Zachary Saine; KaspaChess | Kaspa Chess | Kaspa; Volclus; Molton; ViperKing | Viper King; The Chess Giant | Chess Giant | Solomon Ruddell; King Takes King; Chess with Akeem | Akeem; Alessia Santeramo; GJ Chess; Biswa Kalyan Rath | Biswa; Tanmay Bhat; Disguised Toast; Hafu; Forsen; Voyboy; Myth; Rubius | El Rubius; Sardoche; Anna-Maja Kazarian; Keti Tsatsalashvili; Josefine Heinemann; Jesse February; Carissa Yip; Caleb Denby; Can Kabadayi | Dr Can's Chess Clinic | Dr Can; Jesse James | Complete Chess; Tamara Chess | Tamara; Chess Centurion; Professor Chess; The Checkmate Corner | Checkmate Corner; Stellar Chess; Zefcatt | Sara Herman; Advice Cabinet; Roderick Nava; Deniel Causo | Biyaherong Chess Coach; Jules Gambit; Marc Quenehen; Joachim Mouhamad; Kamryn; Shakkilinna | ChessCastle Shakkilinna; MRFchess | MRF Chess; bobabeadss | bobabeads; sadisticTushi; Dr. Mike Chess | Dr Mike; Zach Slag; Daniel Greiner | KingsBishopChess; Evergreen Chess; liveAthena; ItsMrSkyChess; GreigoChess | Greigo; SoutaChess | Souta Chess; Rachangel";
/** Channels with a team behind them. */
const TEAMS =
  "Take Take Take; chess24; FIDE | FIDE Chess; Lichess; Levitov Chess | Ilya Levitov; Charlotte Chess Center";
/** Part of many channel names, and no answer by themselves. */
const TOO_LITTLE =
  "Chess; Chess Channel; Coach; Chess Coach; Center; Clinic; Corner; Doctor; Club; Website";

const influencers = [
  q({
    id: "chess-streamers",
    family: "influencers",
    prompt: "Name a chess streamer or YouTuber.",
    difficulty: 1,
    people: true,
    answers: [
      LEVY,
      HIKARU,
      MAGNUS,
      ALEXANDRA,
      CRAMLING,
      AGADMATOR,
      DANYA,
      ANDREA,
      ROSEN,
      CHESSBRAH,
      NEMO,
      NIEMANN,
      FINEGOLD,
      SAMAY,
      RUDOLF,
      DINA,
      AMAN,
      CHESSDOTCOM,
      LUDWIG,
      FABI,
      TANIA,
      SAGAR,
      WILLIAMS,
      HANGING,
      BARTHOLOMEW,
      REY,
      RENSCH,
      POKIMANE,
      TYLER1,
      XQC,
      CRITIKAL,
      GIRI,
      VIDIT,
      HESS,
      KING,
      SMIRNOV,
      CHESSNETWORK,
      DIVIS,
      CUENCA,
      WITTY,
      OTHER_GMS,
      MORE_NOT_GMS,
      TEAMS,
      NOT_GMS,
    ].join(";"),
    rejects: TOO_LITTLE,
  }),
  q({
    id: "chess-youtubers",
    family: "influencers",
    prompt: "Name someone who posts chess videos on YouTube.",
    difficulty: 1,
    people: true,
    answers: [
      LEVY,
      HIKARU,
      CRAMLING,
      AGADMATOR,
      MAGNUS,
      ALEXANDRA,
      ROSEN,
      DANYA,
      ANDREA,
      FINEGOLD,
      CHESSBRAH,
      NEMO,
      HANGING,
      CHESSDOTCOM,
      SAMAY,
      FABI,
      NIEMANN,
      AMAN,
      DINA,
      RUDOLF,
      WILLIAMS,
      BARTHOLOMEW,
      SAGAR,
      REY,
      KING,
      SMIRNOV,
      CHESSNETWORK,
      TANIA,
      RENSCH,
      HESS,
      VIDIT,
      GIRI,
      DIVIS,
      CUENCA,
      WITTY,
      OTHER_GMS,
      MORE_NOT_GMS,
      TEAMS,
      NOT_GMS,
    ].join(";"),
    rejects: TOO_LITTLE,
  }),
  q({
    id: "chess-twitch-kick",
    family: "influencers",
    prompt: "Name someone who has streamed chess on Twitch or Kick.",
    difficulty: 1,
    people: true,
    answers: [
      HIKARU,
      LEVY,
      ALEXANDRA,
      MAGNUS,
      CHESSBRAH,
      DANYA,
      ANDREA,
      ROSEN,
      CRAMLING,
      NEMO,
      NIEMANN,
      AMAN,
      LUDWIG,
      XQC,
      TYLER1,
      POKIMANE,
      CRITIKAL,
      CHESSDOTCOM,
      RUDOLF,
      DINA,
      FINEGOLD,
      SAMAY,
      BARTHOLOMEW,
      WILLIAMS,
      FABI,
      TANIA,
      RENSCH,
      HESS,
      GIRI,
      VIDIT,
      CHESSNETWORK,
      REY,
      DIVIS,
      CUENCA,
      WITTY,
      OTHER_GMS,
      MORE_NOT_GMS,
      TEAMS,
      NOT_GMS,
    ].join(";"),
    rejects: TOO_LITTLE,
  }),
  q({
    id: "influencer-grandmasters",
    family: "influencers",
    prompt: "Name a chess streamer or YouTuber who is a grandmaster.",
    difficulty: 2,
    people: true,
    answers: [
      HIKARU,
      MAGNUS,
      DANYA,
      CHESSBRAH,
      FINEGOLD,
      NIEMANN,
      AMAN,
      FABI,
      WILLIAMS,
      GIRI,
      VIDIT,
      HESS,
      KING,
      SMIRNOV,
      CUENCA,
      OTHER_GMS,
    ].join(";"),
    rejects:
      "Levy Rozman; GothamChess; Gotham; Levy; Alexandra Botez; Botez; Andrea Botez; Anna Cramling; agadmator; Eric Rosen; Rosen; Nemo Zhou; Nemo; Dina Belenkaya; Anna Rudolf; John Bartholomew",
  }),
  q({
    id: "influencer-not-grandmasters",
    family: "influencers",
    prompt: "Name a chess streamer or YouTuber who is not a grandmaster.",
    difficulty: 1,
    people: true,
    answers: [
      LEVY,
      ALEXANDRA,
      CRAMLING,
      AGADMATOR,
      ANDREA,
      ROSEN,
      NEMO,
      SAMAY,
      DINA,
      RUDOLF,
      LUDWIG,
      HANGING,
      TANIA,
      BARTHOLOMEW,
      SAGAR,
      POKIMANE,
      TYLER1,
      XQC,
      CRITIKAL,
      RENSCH,
      REY,
      CHESSNETWORK,
      DIVIS,
      WITTY,
      MORE_NOT_GMS,
      NOT_GMS.replace("Saint Louis Chess Club | St Louis Chess Club; ", "").replace(
        "Chessable; ChessBase; ",
        "",
      ),
    ].join(";"),
    rejects:
      TOO_LITTLE +
      "; Hikaru Nakamura; Hikaru; Nakamura; Magnus Carlsen; Magnus; Carlsen; Daniel Naroditsky; Naroditsky; Danya; Ben Finegold; Finegold; Eric Hansen; Hansen; Hans Niemann; Niemann; Aman Hambleton; Hambleton; Simon Williams",
  }),
];

// ---------------------------------------------------------------- books, screen and fiction

const books = [
  q({
    id: "chess-authors",
    family: "books",
    prompt: "Name someone who has written a chess book.",
    difficulty: 1,
    people: true,
    answers:
      "Garry Kasparov | Gary Kasparov; Bobby Fischer; Levy Rozman | GothamChess | Gotham | Levy; Jeremy Silman; Aron Nimzowitsch | Aaron Nimzowitsch; Mikhail Tal; José Raúl Capablanca; Anatoly Karpov; Emanuel Lasker; Yasser Seirawan; Judit Polgár; Magnus Carlsen; Viswanathan Anand | Vishy Anand; László Polgár | Laszlo Polgar; Susan Polgar; Mark Dvoretsky; John Nunn; David Bronstein; Alexander Alekhine; Irving Chernev; Fred Reinfeld; Bruce Pandolfini; Hikaru Nakamura | Hikaru; Mikhail Botvinnik; Jacob Aagaard; Siegbert Tarrasch; Alexander Kotov; Reuben Fine; Richard Réti; Max Euwe; Vasily Smyslov; Paul Keres; Josh Waitzkin | Joshua Waitzkin; Axel Smith; Boris Gelfand; Danny Rensch | Daniel Rensch; Jennifer Shahade; Maurice Ashley; Howard Staunton; Edward Lasker; Eugene Znosko-Borovsky; Murray Chandler; Raymond Keene; Lev Polugaevsky; Yuri Averbakh; John Watson; Andrew Soltis | Andy Soltis; Jonathan Rowson; Simon Williams; Nigel Short; Savielly Tartakower; Jan Timman; Artur Yusupov; Johan Hellsten; Jesús de la Villa | Jesus de la Villa; Lev Alburt; Wolfgang Uhlmann; Dan Heisman; Eric Schiller; Cyrus Lakdawala; Tony Gallagher | Joe Gallagher; Ben Finegold; Karsten Müller | Karsten Mueller; Vladimir Vuković | Vladimir Vukovic; Ludek Pachman; Philidor | François-André Danican Philidor; Pedro Damiano; Ruy López de Segura | Ruy Lopez; Lucena | Luis Ramírez de Lucena; Gioachino Greco; Alexei Shirov; Willy Hendriks; Neil McDonald; John Emms; Graham Burgess; Tim Krabbé; Edward Winter; David Shenk; Frank Brady; Viktor Korchnoi; Vladimir Kramnik; Tigran Petrosian; Larry Evans; I. A. Horowitz | Al Horowitz; Arthur Bisguier; Mihail Marin; Peter Heine Nielsen; Gukesh Dommaraju; Koneru Humpy; Nick de Firmian; Wilhelm Steinitz; Jan Gustafsson; Sam Shankland; Alexander Khalifman; Boris Avrukh; Lars Schandorff; Robert Byrne; Ray Cheng",
  }),
  q({
    id: "chess-books",
    family: "books",
    prompt: "Name a book about chess.",
    difficulty: 3,
    answers:
      "The Queen's Gambit | Queens Gambit; My 60 Memorable Games | 60 Memorable Games | My Sixty Memorable Games; How to Win at Chess; Bobby Fischer Teaches Chess; Chess for Dummies; My System; How to Reassess Your Chess | Reassess Your Chess; My Great Predecessors | Kasparov on My Great Predecessors; The Woodpecker Method | Woodpecker; Logical Chess: Move by Move | Logical Chess; Silman's Complete Endgame Course | Complete Endgame Course; Chess Story | The Royal Game; Searching for Bobby Fischer; Endgame | Endgame Bobby Fischer; Chess Fundamentals; Chess: 5334 Problems | 5334 Problems | Chess 5334 Problems Combinations and Games | Laszlo Polgar's Chess; Dvoretsky's Endgame Manual | Endgame Manual; The Amateur's Mind; 100 Endgames You Must Know; Modern Chess Openings | MCO; Winning Chess Tactics | Winning Chess Strategies | Winning Chess Openings; The Art of Attack in Chess | Art of Attack; Think Like a Grandmaster; Zurich 1953 | Zurich International Chess Tournament 1953; The Life and Games of Mikhail Tal | Life and Games of Mikhail Tal; How Life Imitates Chess; Deep Thinking; The Immortal Game; 1001 Chess Exercises for Beginners | 1001 Chess Exercises; Everyone's First Chess Workbook; Game Changer; The Art of Learning; Lasker's Manual of Chess; Chess Praxis; My Best Games | My Best Games of Chess; The Steps Method | Step by Step; Fundamental Chess Openings | FCO; Batsford Chess Openings; Encyclopedia of Chess Openings | ECO; The Oxford Companion to Chess | Oxford Companion to Chess; Bobby Fischer Goes to War; The Rookie; Chess Bitch; Queen of Katwe; The Mammoth Book of the World's Greatest Chess Games | Mammoth Book; The Most Instructive Games of Chess Ever Played; Pandolfini's Endgame Course; The Seven Deadly Chess Sins; Chess for Zebras; The Soviet Chess Primer; Secrets of Modern Chess Strategy; Modern Ideas in Chess; Masters of the Chessboard; The Game of Chess | Game of Chess; Ideas Behind the Chess Openings; Practical Chess Exercises; Build Up Your Chess; Basic Chess Endings; Mastering the Chess Openings; Chess Openings for Dummies; The Complete Book of Chess Strategy; Reassess Your Chess Workbook; Birth of the Chess Queen; White King and Red Queen; The Luzhin Defense | The Defense; Think Like a Super-GM; Move First, Think Later; Chess Strategy for Club Players; The Chess Player's Handbook | Chess Players Handbook; Analysis of the Game of Chess | Analyse du jeu des Echecs; Questions of Modern Chess Theory; Recognizing Your Opponent's Resources; Check & Mate | Check and Mate",
  }),
];

const fiction = [
  q({
    id: "chess-in-stories",
    family: "fiction",
    prompt: "Name a novel, story or play that features chess.",
    difficulty: 2,
    answers:
      "The Queen's Gambit | Queens Gambit; Harry Potter and the Sorcerer's Stone | Harry Potter | Harry Potter and the Philosopher's Stone | Sorcerers Stone | Philosophers Stone; Through the Looking-Glass | Alice Through the Looking Glass | Alice in Wonderland | Looking Glass; The Royal Game | Chess Story | Schachnovelle; The Defense | The Luzhin Defense | The Luzhin Defence; The Tempest; Check & Mate | Check and Mate; Queen of Katwe; The Yiddish Policemen's Union; The Flanders Panel; Chess | Chess the Musical; The Westing Game; The Eight; Murphy; The Game of Kings | Lymond Chronicles; The Seventh Seal; Pebble in the Sky; The Chessmen of Mars | Chessmen of Mars; The Twelve Chairs; From Russia with Love; A Game of Thrones | Game of Thrones | A Song of Ice and Fire; Twilight | Breaking Dawn; The Big Sleep; The High Window; The Lüneburg Variation | Luneburg Variation; The Chess Machine; Zugzwang; The Player of Games; The Squares of the City; The Moving Finger | The Big Four; The Discworld | Thud; Sherlock Holmes | The Adventure of the Retired Colourman; The Book of the Duchess; A Game at Chess; The Waste Land; Endgame; The Mysterious Benedict Society; The Bishop Murder Case",
  }),
  q({
    id: "fictional-players",
    family: "fiction",
    prompt: "Name a fictional character who plays chess.",
    difficulty: 1,
    people: true,
    answers:
      "Beth Harmon | Elizabeth Harmon | Beth | Harmon; Ron Weasley | Ron; Harry Potter | Harry; Professor X | Charles Xavier | Professor Xavier | Xavier; Magneto | Erik Lehnsherr; Benny Watts | Benny; Sherlock Holmes | Sherlock; Spock | Mr Spock; Hermione Granger | Hermione; Geri; Harry Beltik | Beltik; Vasily Borgov | Borgov; Mr. Shaibel | Shaibel | William Shaibel; Townes | D L Townes; Alice; Captain Kirk | Kirk | James T Kirk; Death | The Grim Reaper | Grim Reaper; Chewbacca | Chewie; R2-D2 | R2D2 | Artoo; HAL 9000 | HAL; Lelouch | Lelouch vi Britannia | Lelouch Lamperouge; Gandalf; Moriarty | Professor Moriarty | James Moriarty; Dr. House | Gregory House | House; Frasier Crane | Frasier; Homer Simpson | Homer; Lisa Simpson | Lisa; Sheldon Cooper | Sheldon; Leonard Hofstadter | Leonard; Luzhin | Aleksandr Luzhin; Kronsteen; Data | Commander Data; Antonius Block | The Knight; Edward Cullen; Bella Swan; Carlisle Cullen; Emmett Cullen; Philip Marlowe; Meyer Landsman; The Red Queen | Red Queen; The White Queen | White Queen; Ferdinand; Miranda; Rick Blaine | Rick; Eldon Tyrell | Tyrell; J. F. Sebastian | Sebastian; Roy Batty; Dr. Watson | John Watson | Watson; C-3PO | C3PO; Han Solo; Luke Skywalker; Hercule Poirot | Poirot; Captain Picard | Jean-Luc Picard | Picard; Deanna Troi | Troi; Sora and Shiro | Shiro | Sora; Turtle Wexler | Turtle; Patrick Jane; Frank Underwood; Martin Crane; Wednesday Addams | Wednesday; Gomez Addams | Gomez; Thomas Crown; Vicki Anderson",
    rejects: "Bobby Fischer; Magnus Carlsen; Garry Kasparov",
  }),
  q({
    id: "chess-on-screen",
    family: "fiction",
    prompt: "Name a film or TV show with a memorable chess scene.",
    difficulty: 1,
    answers:
      "The Queen's Gambit | Queens Gambit; Harry Potter | Harry Potter and the Sorcerer's Stone | Harry Potter and the Philosopher's Stone | Sorcerers Stone | Philosophers Stone; Star Wars | Star Wars A New Hope | A New Hope; X-Men | X Men | X-Men First Class | X2 | X-Men Days of Future Past; Searching for Bobby Fischer | Innocent Moves; Pawn Sacrifice; Queen of Katwe; Star Trek; The Seventh Seal | Seventh Seal; 2001: A Space Odyssey | 2001 | Space Odyssey; Geri's Game; Sherlock Holmes: A Game of Shadows | Sherlock Holmes | A Game of Shadows; Blade Runner; From Russia with Love | James Bond; Casablanca; Twilight | Breaking Dawn; The Wire; Independence Day; The Shawshank Redemption | Shawshank Redemption | Shawshank; Magnus; The Lord of the Rings | Lord of the Rings | The Return of the King | Return of the King; Game of Thrones; The Big Bang Theory | Big Bang Theory; The Simpsons | Simpsons; House | House MD | Dr House; Frasier; Seinfeld; Lupin; Code Geass; No Game No Life; The Thomas Crown Affair | Thomas Crown Affair; Computer Chess; The Luzhin Defence | Luzhin Defense; Critical Thinking; Fresh; The Coldest Game; Knights of the South Bronx; Life of a King; Dangerous Moves; Knight Moves; Columbo; The Mentalist; Doctor Who; Sherlock; Wednesday; The Addams Family | Addams Family; Monk; Endgame; Brooklyn Nine-Nine; Chess Fever; The Prisoner; Night Moves; Revolver; Mr. Robot | Mr Robot; Person of Interest; The Chess Players | Shatranj Ke Khilari; Wazir; Queen to Play; The Dark Horse; Fahim; A Matter of Life and Death; Billions; The Blacklist; Criminal Minds",
  }),
];

// ---------------------------------------------------------------- celebrities

const celebrities = [
  q({
    id: "celebrities",
    family: "celebrities",
    prompt: "Name a celebrity known to play or enjoy chess.",
    difficulty: 1,
    people: true,
    answers:
      "Bill Gates; Will Smith; Elon Musk | Elon; MrBeast | Mr Beast | Jimmy Donaldson; Pokimane; Ludwig | Ludwig Ahgren; Madonna; Bob Dylan; Woody Harrelson; Mark Zuckerberg | Zuckerberg; Arnold Schwarzenegger | Arnold | Arnie; Howard Stern; Mohamed Salah | Mo Salah | Salah; Kanye West | Kanye | Ye; xQc; Tyler1; MoistCr1TiKaL | Moist Critikal | penguinz0 | Charlie White; Andrew Tate; Sting; Ray Charles; John Lennon; Humphrey Bogart; Charlie Chaplin; Marlon Brando; John Wayne; Stanley Kubrick; Boris Becker; Novak Djokovic; Carlos Alcaraz; Christian Pulisic | Pulisic; Trent Alexander-Arnold | Trent; Pep Guardiola; Anthony Joshua; Lennox Lewis; Vitali Klitschko | Klitschko; Wladimir Klitschko; Victor Wembanyama | Wembanyama; Jaylen Brown; Derrick Rose; Klay Thompson; Joe Burrow; Kyler Murray; Chidobe Awuzie; Larry Fitzgerald; Drue Tranquill; Justin Reid; GZA; RZA; Jay-Z | Jay Z; Bono; Peter Thiel; Demis Hassabis; Richard Branson; Jimmy Carter; Arsene Wenger | Wenger; Steve Davis; Rainn Wilson; Luka Doncic; Aamir Khan",
    rejects: "Magnus Carlsen; Garry Kasparov; Hikaru Nakamura; Bobby Fischer",
  }),
  q({
    id: "historical-players",
    family: "celebrities",
    prompt: "Name a historical figure who played chess.",
    difficulty: 1,
    people: true,
    answers:
      "Napoleon Bonaparte | Napoleon | Bonaparte; Benjamin Franklin | Ben Franklin | Franklin; Albert Einstein | Einstein; Thomas Jefferson | Jefferson; Abraham Lincoln | Lincoln; Queen Elizabeth I | Elizabeth I | Queen Elizabeth | Elizabeth; Karl Marx | Marx; Vladimir Lenin | Lenin; Leo Tolstoy | Tolstoy; Alan Turing | Turing; Che Guevara | Che; Fidel Castro | Castro; Ivan the Terrible | Ivan IV; Voltaire; Jean-Jacques Rousseau | Rousseau; Marcel Duchamp | Duchamp; Vladimir Nabokov | Nabokov; Charlie Chaplin | Chaplin; Theodore Roosevelt | Teddy Roosevelt | Roosevelt; George Washington | Washington; Leon Trotsky | Trotsky; King Charles I | Charles I; Henry VIII | King Henry VIII; Catherine the Great | Catherine II; Peter the Great | Peter I; Louis XIII; Frederick the Great | Frederick II; Charlemagne; Timur | Tamerlane; Harun al-Rashid; Saladin; Richard the Lionheart | Richard I; William the Conqueror; King Canute | Cnut | Canute the Great; Pope John Paul II | John Paul II; Pope Leo XIII | Leo XIII; Claude Shannon | Shannon; John von Neumann | von Neumann; Aleister Crowley | Crowley; Sergei Prokofiev | Prokofiev; Dmitri Shostakovich | Shostakovich; Alexander Pushkin | Pushkin; Johann Wolfgang von Goethe | Goethe; Edgar Allan Poe | Poe; Lewis Carroll; Stefan Zweig | Zweig; Ludwig Wittgenstein | Wittgenstein; Sigmund Freud | Freud; Humphrey Bogart | Bogart; John Lennon | Lennon; James Madison | Madison; John Quincy Adams | Quincy Adams; Rutherford B. Hayes | Hayes; Robespierre | Maximilien Robespierre; Denis Diderot | Diderot; Alfonso X | Alfonso the Wise; Isabella I of Castile | Queen Isabella | Isabella; Ferdinand II of Aragon | King Ferdinand; Caliph al-Mamun | Al-Mamun; Akbar | Akbar the Great; Khosrow I; Gottfried Leibniz | Leibniz; Leonhard Euler | Euler; Bonar Law | Andrew Bonar Law; Paul Morphy | Morphy; Wilhelm Steinitz | Steinitz; Philidor; Ruy López | Ruy Lopez",
  }),
];

// ---------------------------------------------------------------- places

const NATIONS = {
  usa: "United States | USA | US | America | United States of America | U.S.",
  ussr: "Soviet Union | USSR | U.S.S.R. | Soviets",
  uk: "England | UK | United Kingdom | Great Britain | Britain",
  nl: "Netherlands | The Netherlands | Holland",
};
const places = [
  q({
    id: "olympiad-golds",
    family: "nations",
    prompt: "Name a country that has won Chess Olympiad gold, open or women’s.",
    difficulty: 1,
    answers: `${NATIONS.usa}; Russia; India; China; ${NATIONS.ussr}; Ukraine; Armenia; Uzbekistan; Hungary; Georgia; Germany; Poland; Yugoslavia; Israel`,
    rejects: "Norway; England; France",
  }),
  q({
    id: "champion-countries",
    family: "nations",
    prompt: "Name a country that has produced a World Chess Champion, men’s or women’s.",
    difficulty: 1,
    answers: `Russia; ${NATIONS.usa}; Norway; India; China; ${NATIONS.ussr}; Cuba; Germany; Ukraine; Uzbekistan; Hungary; ${NATIONS.nl}; Bulgaria; Armenia; Georgia; Azerbaijan; Latvia; Austria; Czech Republic | Czechia | Czechoslovakia; ${NATIONS.uk}; France`,
  }),
  q({
    id: "countries-2700",
    family: "nations",
    prompt: "Name a country that has had a player rated 2700 or higher.",
    difficulty: 1,
    answers: `${NATIONS.usa}; Russia; Norway; India; China; ${NATIONS.uk}; France; ${NATIONS.nl}; Germany; Ukraine; Armenia; Azerbaijan; Uzbekistan; Hungary; Poland; Israel; ${NATIONS.ussr}; Spain; Bulgaria; Iran; Italy; Czech Republic | Czechia; Romania; Cuba; Vietnam; Turkey | Türkiye; Philippines | The Philippines; Egypt; Georgia; Croatia; Belarus; Serbia; Slovakia; Slovenia; Denmark; Latvia; Moldova; Austria; Bosnia and Herzegovina | Bosnia; Switzerland; Yugoslavia`,
  }),
  q({
    id: "countries-many-gms",
    family: "nations",
    prompt: "Name a country that has had at least 20 grandmasters.",
    difficulty: 1,
    answers: `Russia; ${NATIONS.usa}; India; China; Germany; France; ${NATIONS.uk}; Spain; Ukraine; Hungary; Poland; ${NATIONS.nl}; ${NATIONS.ussr}; Israel; Norway; Armenia; Cuba; Argentina; Azerbaijan; Georgia; Uzbekistan; Kazakhstan; Serbia; Bulgaria; Romania; Czech Republic | Czechia; Croatia; Italy; Sweden; Greece; Turkey | Türkiye; Iran; Canada; Yugoslavia; Belarus; Latvia`,
  }),
];

// ---------------------------------------------------------------- engines, sites and variants

const sites = [
  q({
    id: "chess-sites",
    family: "sites",
    prompt: "Name a website or app for chess.",
    difficulty: 1,
    answers:
      "Chess.com | Chess com | Chesscom; Lichess | Lichess.org; Chessable; Chess24 | Chess 24; ChessBase; ChessKid | Chess Kid; Internet Chess Club | ICC | Chess Club; Aimchess | Aim Chess; ChessTempo | Chess Tempo; Chess Tactics Server; FIDE | FIDE Online Arena | Fide.com; Playchess; Free Internet Chess Server | FICS; ChessCube; Dr. Wolf | Dr Wolf | Learn Chess with Dr Wolf; Play Magnus | Magnus Trainer; Duolingo; Chessgames.com | Chessgames; Chess Results | Chess-Results.com; 2700chess | 2700 Chess; GameKnot | Game Knot; Red Hot Pawn | RedHotPawn; Follow Chess | FollowChess; Noctie | Noctie AI; Chessify; Listudy; DecodeChess | Decode Chess; Chess Vision | ChessVision | Chessvision.ai; Chessbook | Chess Book; Chess Position Trainer; Take Take Take | TakeTakeTake; Chessbomb | Chess Bomb; The Week in Chess | TWIC; Yahoo Chess | Yahoo Games; Pogo; SparkChess | Spark Chess; Chess Ultra; Chess Tiger; Chess Prince; Shredder Chess | Shredderchess; US Chess | USCF | Uschess.org; 365Chess | 365 Chess | 365chess.com; Instant Chess; ChessWorld | Chess World; PlayOK; Pychess | PyChess; Chessmaster; Woodpecker Chess; Stockfish; iChess | iChess.net; Chessdom; New in Chess; Echess | eChess; Real Chess; Board Game Arena | BoardGameArena; Kasparovchess | Kasparov Chess; Modern Chess; Chess Royale; Really Bad Chess; Elometer; Chessmonitor | Chess Monitor; OpeningTree | Opening Tree; Killer Chess Training; CT-ART; Chess Dojo | ChessDojo",
  }),
  q({
    id: "chess-computers",
    family: "sites",
    prompt: "Name a famous chess computer, engine or bot.",
    difficulty: 1,
    answers:
      "Stockfish; Deep Blue | IBM Deep Blue | DeepBlue; AlphaZero | Alpha Zero; Leela Chess Zero | Leela | Lc0 | LCZero; Komodo | Komodo Dragon | Dragon; The Mechanical Turk | Mechanical Turk | The Turk | Turk | Automaton; Martin | Martin bot; Mittens; Rybka; Fritz | Deep Fritz; Houdini; HAL 9000 | HAL; Torch; Chessmaster | Chess Master; Nelson; Maia | Maia Chess; Shredder | Deep Shredder; Deep Thought; Battle Chess; Junior | Deep Junior; ChatGPT | GPT; Hiarcs; Crafty; GNU Chess | GnuChess; Hydra; Cray Blitz; Belle; Mephisto; Sargon; Kaissa; Turochamp; El Ajedrecista | Ajedrecista; Ajeeb; Chess Titans; Fat Fritz; Fire; Ethereal; Berserk; Critter; Naum; Zappa; Fruit; Chess Genius; Rebel; Nimzo; ChipTest; HiTech; Mac Hack; Jimmy; Antonio; Isabel; Wally; Li; Maria; Elani; Emir; Sven; Micromax | Micro-Max; Sunfish; Obsidian; PlentyChess; Reckless; Viridithas; Alexandria; Caissa; Koivisto; RubiChess; Seer; Igel; Arasan; Gull; Andscacs; Booot; Texel; Rodent; Glaurung; Toga | Toga II; Chess 4.6 | Chess 4.5 | Chess 4.0 | Chess 4.7; Laser; Xiphos; Minic; Clover; Allie | AllieStein; Sjeng | Deep Sjeng; Nemorino; Pedone; Wasp; Vajolet; Equinox; Bouquet; IvanHoe; RobboLito; Strelka; Spike; Senpai; Protector; Scorpio; Winter; Velvet; Renegade; Stormphrax; Altair; Integral; Halogen; Starzix; Black Marlin; Weiss; Cuckoo; Phalanx; Ruffian; Tiger | Chess Tiger; The King; Socrates | Star Socrates; Patricia",
  }),
];

const variants = [
  q({
    id: "online-variants",
    family: "variants",
    prompt: "Name a chess variant you can play on Chess.com or Lichess.",
    difficulty: 1,
    answers:
      "Chess960 | Chess 960 | 960 | Fischer Random | Fischer Random Chess | Freestyle | Freestyle Chess; Bughouse | Bug House | Bughouse Chess | Siamese; Crazyhouse | Crazy House; Four-Player Chess | 4 Player Chess | 4 Player | Four Player | 4 Player Teams; King of the Hill; Duck Chess | Duck; Antichess | Anti Chess | Giveaway | Giveaway Chess | Losing Chess | Suicide Chess; Atomic | Atomic Chess; Three-Check | 3 Check | Three Checks; Horde | Horde Chess; Fog of War | Fog of War Chess | Dark Chess; Racing Kings | King Race; Spell Chess; Setup Chess | Set Up Chess; Blindfold | Blindfold Chess; Torpedo | Torpedo Chess; Capablanca Chess | Capablanca; Seirawan Chess | Seirawan; Paradigm Chess30 | Paradigm; Sideways Pawns; Chaturanga; Chaturaji; Grasshopper Chess | Grasshopper; Xiangqi | Chinese Chess; Los Alamos | Los Alamos Chess; Berolina | Berolina Chess; Knightmate; Gothic Chess | Gothic; Grand Chess; Dragon Chess; Self-Partner | Self Partner; Hexagonal Chess; Minichess | Mini Chess; Omega Chess | Omega; No Castling | No Castling Chess; From Position | Custom; Hand and Brain",
    rejects: "Blitz; Bullet; Rapid; Classical; Daily; Standard; Puzzle Rush; Hyperbullet",
  }),
  q({
    id: "chess-relatives",
    family: "variants",
    prompt: "Name a board game similar to chess.",
    difficulty: 1,
    answers:
      "Checkers | Draughts; Go | Weiqi | Baduk; Shogi | Japanese Chess; Xiangqi | Chinese Chess; Stratego; Chaturanga; Shatranj; Backgammon; Othello | Reversi; Chinese Checkers; Hive; Janggi | Korean Chess; Makruk | Thai Chess; Risk; Battle Chess; Onitama; Three-Dimensional Chess | 3D Chess | Tri-Dimensional Chess | Star Trek Chess; Dejarik | Holochess; Arimaa; Khet | Laser Chess; Tafl | Hnefatafl | Viking Chess; Nine Men's Morris | Mill | Morris; Connect Four | Connect 4; Senet; Jungle | Dou Shou Qi | Animal Chess; Tak; Quoridor; Abalone; Santorini; Sittuyin | Burmese Chess; Shatar | Mongolian Chess; Senterej | Ethiopian Chess; Tamerlane Chess; Courier Chess; Cyvasse; Hexapawn; Chaturaji; The Duke; Feudal; Gess; Navia Dratp; Jetan | Martian Chess; Dragonchess; Chessers; Fanorona; Lines of Action; Pente; Gomoku; Mancala; Banqi; Ouk Chatrang | Cambodian Chess; Halma; International Draughts; YINSH; Tzaar; Blokus; Quarto; Shobu; Pylos; Kamisado; Camelot; Rithmomachia; Konane; Surakarta",
  }),
];

const events = [
  q({
    id: "tournaments",
    family: "events",
    prompt: "Name a chess tournament.",
    difficulty: 1,
    answers:
      "World Chess Championship | World Championship | World Championships | World Chess Championships | Worlds | FIDE World Championship; Candidates Tournament | Candidates | FIDE Candidates; Chess Olympiad | Olympiad | Chess Olympics | Olympics; World Cup | Chess World Cup | FIDE World Cup; Tata Steel | Tata Steel Chess | Tata Steel Masters | Tata Steel Chess Tournament | Wijk aan Zee | Corus | Hoogovens; Titled Tuesday; Norway Chess | Altibox Norway Chess; U.S. Championship | US Chess Championship | American Championship | United States Championship; Sinquefield Cup; World Blitz Championship | World Blitz; World Rapid Championship | World Rapid | World Rapid and Blitz Championship | World Rapid and Blitz; PogChamps | Pog Champs; Speed Chess Championship | Speed Chess; Grand Swiss | FIDE Grand Swiss; Women's World Championship | Women's World Chess Championship; Grand Chess Tour; Freestyle Chess Grand Slam | Freestyle Grand Slam | Freestyle Chess | Freestyle; Champions Chess Tour | Meltwater Champions Chess Tour; Women's Candidates Tournament | Women's Candidates; World Junior Championship | World Junior | World Juniors | World Junior Chess Championship; London Chess Classic | London Classic; U.S. Open | US Open Chess Championship; World Open; Freestyle Friday; Esports World Cup | EWC; Linares; Dortmund | Dortmund Sparkassen | Sparkassen; Gibraltar | Gibraltar Masters | Gibraltar Open | Tradewise Gibraltar; Grand Prix | FIDE Grand Prix; Women's World Cup | FIDE Women's World Cup; Global Chess League; Pro Chess League; Bundesliga | Chess Bundesliga | Schachbundesliga; Weissenhaus | Weissenhaus Freestyle Chess Challenge; European Championship | European Individual Championship | European Individual Chess Championship; European Team Championship | European Team Chess Championship; World Team Championship | World Team Chess Championship; Reykjavik Open | Reykjavik; Isle of Man | Isle of Man International; Chicago Open; Biel | Biel Chess Festival | Biel Grandmaster Tournament; Hastings | Hastings Congress | Hastings International Chess Congress; Tal Memorial; Superbet Chess Classic | Superbet Rapid and Blitz | Superbet; Saint Louis Rapid and Blitz | St Louis Rapid and Blitz; Bullet Chess Championship; Clutch Chess; Aeroflot Open | Aeroflot; Qatar Masters | Qatar Masters Open; Chennai Grand Masters | Chennai Grandmasters; Prague Chess Festival | Prague Masters | Prague; Sharjah Masters | Sharjah; Dubai Open | Dubai; Cairns Cup; British Championship | British Chess Championship; Russian Championship | Russian Chess Championship | Russian Superfinal; Soviet Championship | USSR Championship; Indian Championship | Indian National Championship; Women's Grand Prix | FIDE Women's Grand Prix; U.S. Women's Championship | US Women's Chess Championship; National Championship | Nationals | National Championships; State Championship | States; World Youth Championship | World Youth Chess Championship | World Youth; World Cadet Championship | World Cadets | World Cadet; World Senior Championship | World Seniors | World Senior; U.S. Junior Championship | US Juniors; Denker Tournament of High School Champions | Denker; World Amateur Championship | World Amateur; Capablanca Memorial; Gashimov Memorial | Shamkir | Shamkir Chess | Vugar Gashimov Memorial; Rubinstein Memorial; Chessable Masters; Airthings Masters; Magnus Carlsen Invitational; Charity Cup; Lindores Abbey | Lindores Abbey Rapid Challenge; Skilling Open; Opera Euro Rapid; Goldmoney Asian Rapid; FTX Crypto Cup | Crypto Cup; Armageddon Championship Series | Armageddon Series; Titled Arena | Lichess Titled Arena; Melody Amber | Amber; Bilbao Masters | Bilbao | Grand Slam Final; Zurich Chess Challenge | Zurich; Cappelle-la-Grande | Cappelle la Grande Open; Sigeman | TePe Sigeman | TePe Sigeman and Co; Shenzhen Masters | Shenzhen; Danzhou; WR Chess Masters | WR Masters; Levitov Chess Week; Croatia Rapid and Blitz | Zagreb Rapid and Blitz; Tata Steel India | Tata Steel Chess India; Delhi Open | Delhi International; Interzonal | Interzonals | Interzonal Tournament; Asian Championship | Asian Chess Championship | Asian Continental; African Championship | African Chess Championship; Asian Games; European Club Cup | European Chess Club Cup; Four Nations Chess League | 4NCL; Top 12 | French Team Championship; French Championship; German Championship; Dutch Championship; Polish Championship; Spanish Championship; Italian Championship; Ukrainian Championship; Armenian Championship; Chinese Championship; Canadian Championship | Canadian Open; Australian Championship | Australian Open; Norwegian Championship; Hungarian Championship; Pan American Intercollegiate | Pan-Am Intercollegiate | Pan Ams; London 1851; Hastings 1895; New York 1924 | New York; Moscow 1925 | Moscow; Nottingham 1936 | Nottingham; AVRO 1938 | AVRO; Zurich 1953; Piatigorsky Cup; St. Petersburg 1914 | Saint Petersburg | St Petersburg; Carlsbad 1929 | Carlsbad | Karlsbad; San Remo 1930 | San Remo; Bled 1931 | Bled; Montreal 1979 | Montreal; Tilburg | Interpolis; Alekhine Memorial; Keres Memorial | Paul Keres Memorial; Vidmar Memorial",
  }),
];

export const culture: AuthoredText[] = [
  ...influencers,
  ...books,
  ...fiction,
  ...celebrities,
  ...places,
  ...sites,
  ...variants,
  ...events,
];
