/**
 * Whether the player has just pressed a start button. The game's address does nothing by itself:
 * opened from a bookmark or reloaded between questions, it leads to the title screen.
 */
let pressed = false;
/** Whether that was the walk through the gate, which leaves the screen dark. */
let walked = false;

/**
 * The press is noted in the tab as well. When the site has been updated since the page was opened,
 * the way to the game is a full page load, which forgets everything above.
 */
const KEY = "chessillion:pressed";
/** Long enough for a slow page load, and too short to matter later on. */
const FRESH_MS = 30_000;

export const pressPlay = ({ throughGate = false } = {}) => {
  pressed = true;
  walked = throughGate;
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Without storage, only a full page load asks for a second press.
  }
};

export const cameThroughGate = () => walked;

/** True once for every press. */
export function takeEntrance(): boolean {
  let was = pressed;
  pressed = false;
  try {
    const age = Date.now() - Number(sessionStorage.getItem(KEY) ?? Number.NaN);
    was ||= age >= 0 && age < FRESH_MS;
    sessionStorage.removeItem(KEY);
  } catch {
    // As above.
  }
  return was;
}
