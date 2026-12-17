/**
 * Where on a touch screen each thing is done. Zones are fractions of the
 * screen, so one layout works whichever way the phone is held.
 */
export type ZoneId = 'walk' | 'look' | 'zoomL' | 'zoomR' | 'zoomB';
export interface Zone {
  on: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Zones = Record<ZoneId, Zone>;

export const ZONE_INFO: Record<ZoneId, { name: string; does: string; color: string }> = {
  walk: { name: 'Walk', does: 'Swipe and hold to walk', color: '#3ecf8e' },
  look: { name: 'Look', does: 'Drag to swing the camera', color: '#5b8cff' },
  zoomL: { name: 'Zoom, left edge', does: 'Slide up to come closer', color: '#ffb020' },
  zoomR: { name: 'Zoom, right edge', does: 'Slide up to come closer', color: '#ffb020' },
  zoomB: { name: 'Zoom, bottom edge', does: 'Slide right to come closer', color: '#ff7ab0' },
};
/** Thin strips win over the big areas beneath them. */
export const ZONE_ORDER: ZoneId[] = ['zoomL', 'zoomR', 'zoomB', 'walk', 'look'];

const z = (on: boolean, x: number, y: number, w: number, h: number): Zone => ({ on, x, y, w, h });
export const PRESETS: { id: string; name: string; zones: () => Zones }[] = [
  { id: 'right', name: 'Walk left, look right', zones: () => ({ walk: z(true, 0, 0, 0.5, 1), look: z(true, 0.5, 0, 0.5, 1), zoomL: z(true, 0, 0.14, 0.06, 0.72), zoomR: z(true, 0.94, 0.14, 0.06, 0.72), zoomB: z(false, 0.2, 0.9, 0.6, 0.1) }) },
  { id: 'left', name: 'Look left, walk right', zones: () => ({ walk: z(true, 0.5, 0, 0.5, 1), look: z(true, 0, 0, 0.5, 1), zoomL: z(true, 0, 0.14, 0.06, 0.72), zoomR: z(true, 0.94, 0.14, 0.06, 0.72), zoomB: z(false, 0.2, 0.9, 0.6, 0.1) }) },
  { id: 'thumb', name: 'One thumb', zones: () => ({ walk: z(true, 0, 0.35, 1, 0.65), look: z(true, 0, 0, 1, 0.35), zoomL: z(false, 0, 0.14, 0.06, 0.72), zoomR: z(true, 0.94, 0.1, 0.06, 0.8), zoomB: z(false, 0.2, 0.9, 0.6, 0.1) }) },
];
export const defaultZones = (hand: 'left' | 'right' = 'right') => PRESETS[hand === 'left' ? 1 : 0].zones();

const THIN = 34;
/** The zone in pixels. Edge strips never get too thin for a thumb. */
export function zoneRect(id: ZoneId, q: Zone, W = innerWidth, H = innerHeight) {
  let x = q.x * W, y = q.y * H, w = q.w * W, h = q.h * H;
  if ((id === 'zoomL' || id === 'zoomR') && w < THIN) {
    if (x + w / 2 > W / 2) x -= THIN - w;
    w = THIN;
  }
  if (id === 'zoomB' && h < THIN) {
    y -= THIN - h;
    h = THIN;
  }
  return { x, y, w, h };
}
export function zoneAt(zones: Zones, x: number, y: number): ZoneId | null {
  for (const id of ZONE_ORDER) {
    if (!zones[id].on) continue;
    const r = zoneRect(id, zones[id]);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return id;
  }
  return null;
}
