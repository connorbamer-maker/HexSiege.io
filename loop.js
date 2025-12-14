import { render } from "./render.js";
import { updateEntities } from "./entities.js";

let last = performance.now();

export function startLoop(updateGame) {
  requestAnimationFrame(function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    updateGame(dt);
    updateEntities(dt);
    render();

    requestAnimationFrame(loop);
  });
}
