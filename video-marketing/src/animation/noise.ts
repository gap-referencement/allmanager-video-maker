/**
 * Le pseudo-aléa déterministe des trames dessinées (une carte, un QR code) : la même
 * image à chaque rendu, ce que `Math.random()` ne donnerait pas.
 */
export const hash01 = (x: number, y: number, seed = 0) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + seed * 3.7) * 43758.5453;
  return v - Math.floor(v);
};
