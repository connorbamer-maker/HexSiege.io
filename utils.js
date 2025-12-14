export const nowISO = () => new Date().toISOString();
export const randFrom = (arr) => arr[(Math.random() * arr.length) | 0];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angleTo = (x1,y1,x2,y2) => Math.atan2(y2-y1, x2-x1);
