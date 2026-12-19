// Plain data shared by the browser and the server.
// `room` is the scene's `size`; the still picture shown while the 3D loads is placed with it.
export const SCENES = [
  { id: 'tree', name: 'Velvet tree', tune: 'tannenbaum', voice: 'emma', light: false, room: [5.2, 4.9],
    top: '#6d0a1e', bottom: '#b81f33', ink: '#fff1e2', accent: '#ffc94d', onAccent: '#4a0715', panel: '#fff4ee', panelInk: '#4a0715',
    wrap: { kind: 'stars', base: '#0f5a43', mark: '#ffd36b', ribbon: '#ffc94d' }, bloom: 0.42, snow: 0.35 },
  { id: 'globe', name: 'Snow globe', tune: 'silent', voice: 'andrew', light: false, room: [4.6, 4.6],
    top: '#0c1746', bottom: '#3b5fc0', ink: '#eef3ff', accent: '#ffcf70', onAccent: '#14205a', panel: '#f0f4ff', panelInk: '#14205a',
    wrap: { kind: 'flakes', base: '#2746a8', mark: '#dfe9ff', ribbon: '#ff5a5f' }, bloom: 0.45, snow: 0.5 },
  { id: 'ginger', name: 'Gingerbread', tune: 'wish', voice: 'emma', light: true, room: [5.2, 4.2],
    top: '#ffd3dc', bottom: '#f78fae', ink: '#5c0f26', accent: '#c9122f', onAccent: '#fff5f5', panel: '#fff5f7', panelInk: '#5c0f26',
    wrap: { kind: 'stripes', base: '#fff3f3', mark: '#e0213f', ribbon: '#2aa775' }, bloom: 0.12, snow: 0.25 },
  { id: 'sleigh', name: 'Midnight sleigh', tune: 'jingle', voice: 'andrew', light: false, room: [5.6, 5.0],
    top: '#042a35', bottom: '#1c7f78', ink: '#f2fbef', accent: '#ffe08a', onAccent: '#06343c', panel: '#effaf6', panelInk: '#06343c',
    wrap: { kind: 'dots', base: '#d32f3a', mark: '#fff1dc', ribbon: '#ffe08a' }, bloom: 0.4, snow: 0.3 },
  { id: 'disco', name: 'Disco snowman', tune: 'disco', voice: 'andrew', light: false, room: [5.2, 5.2],
    top: '#22084f', bottom: '#8e1f9c', ink: '#fff0ff', accent: '#5ef0c8', onAccent: '#22084f', panel: '#fbf1ff', panelInk: '#2f0c63',
    wrap: { kind: 'zigzag', base: '#ff3f93', mark: '#ffe14d', ribbon: '#5ef0c8' }, bloom: 0.5, snow: 0.3 },
  { id: 'penguins', name: 'Penguin choir', tune: 'halls', voice: 'emma', light: true, room: [5.0, 4.0],
    top: '#e2f7f5', bottom: '#86d3de', ink: '#0c3150', accent: '#c8400f', onAccent: '#ffffff', panel: '#f1fbfb', panelInk: '#0c3150',
    wrap: { kind: 'scallops', base: '#ff7a3c', mark: '#fff2df', ribbon: '#0c5c8a' }, bloom: 0.1, snow: 0.5 },
  { id: 'garden', name: 'Picture tree', tune: 'wish', voice: 'emma', light: false, room: [6.9, 6.2],
    top: '#052f2b', bottom: '#0f7355', ink: '#f3fff4', accent: '#ffc4da', onAccent: '#3d0a26', panel: '#f1fbf3', panelInk: '#0b3a2d',
    wrap: { kind: 'dots', base: '#0b5c49', mark: '#ffc4da', ribbon: '#ee4a3d' }, bloom: 0.3, snow: 0.3 },
];
export const TUNES = [
  { id: 'jingle', name: 'Jingle Bells' },
  { id: 'disco', name: 'Jingle Bells, disco' },
  { id: 'wish', name: 'We Wish You' },
  { id: 'halls', name: 'Deck the Halls' },
  { id: 'tannenbaum', name: 'O Christmas Tree' },
  { id: 'silent', name: 'Silent Night' },
];
export const LIMITS = { name: 40, message: 420 };
export const sceneById = (id) => SCENES.find((s) => s.id === id) || SCENES[0];
