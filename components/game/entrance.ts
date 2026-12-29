/**
 * Whether the player has just pressed a start button. The game's address does nothing by itself:
 * opened from a bookmark or reloaded between questions, it leads to the title screen.
 */
let pressed = false;
/** Whether that was the walk through the gate, which leaves the screen dark. */
let walked = false;

export const pressPlay = ({ throughGate = false } = {}) => {
  pressed = true;
  walked = throughGate;
};

export const cameThroughGate = () => walked;

export function takeEntrance(): boolean {
  const was = pressed;
  pressed = false;
  return was;
}
