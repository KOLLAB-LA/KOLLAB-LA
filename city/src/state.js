// Single place for the local player's state. TASK-02 (realtime) will read this
// to send position updates and will add other visitors next to it.
export const player = {
  id: null,            // set by the server in TASK-02
  scene: 'gate',       // 'gate' | 'village'
  x: 0, z: 0, ry: 0,   // position on the ground and facing
  moving: false,
  name: '',            // from the check-in form, shown on the name tag
  city: '',
  look: { color: 0xDC1F26, seed: 7 },
};
export const listeners = new Set();
export function setPlayer(patch) { Object.assign(player, patch); listeners.forEach((f) => f(player)); }
