export type HairKind = 'curl' | 'bun' | 'long' | 'short' | 'spiky' | 'hijab' | 'bob' | 'pony' | 'none';
export type Look = {
  hair: HairKind; hairColor: string;
  top: 'hoodie' | 'jacket' | 'sweater' | 'shirt';
  topColor: string; inner?: string; pants: string; shoes?: string; skin?: string;
  glasses?: boolean; backpack?: boolean; pencil?: boolean; blush?: boolean; hs?: number;
};

/** Cast sheet. Add a row = add a character. Colours are deliberately muted except the signature hoodie. */
export const CAST: Record<string, Look> = {
  you:     {hair: 'curl',  hairColor: '#16122b', top: 'hoodie',  topColor: '#d9972b', pants: '#2c3a63', backpack: true},
  tess:    {hair: 'bun',   hairColor: '#8a5a33', top: 'jacket',  topColor: '#2f7f77', inner: '#e8e4f1', pants: '#2a2f4a', pencil: true, blush: true},
  camille: {hair: 'long',  hairColor: '#b8672e', top: 'jacket',  topColor: '#d9644e', inner: '#e8e4f1', pants: '#2a2f4a', blush: true},
  nora:    {hair: 'long',  hairColor: '#1d1626', top: 'sweater', topColor: '#6f4fa8', pants: '#2a2f4a', glasses: true, blush: true},
  kai:     {hair: 'spiky', hairColor: '#1b1b26', top: 'hoodie',  topColor: '#8b8d9c', pants: '#2c3a63'},
  sam:     {hair: 'short', hairColor: '#6b4630', top: 'shirt',   topColor: '#6aa07c', pants: '#2c3a63'},
  lia:     {hair: 'long',  hairColor: '#d8b24a', top: 'sweater', topColor: '#7aa66e', pants: '#2a2f4a', blush: true},
  hana:    {hair: 'hijab', hairColor: '#d9644e', top: 'jacket',  topColor: '#d9644e', pants: '#2a2f4a', blush: true},
  dev:     {hair: 'short', hairColor: '#26202c', top: 'sweater', topColor: '#3d5a8c', pants: '#2c3a63'},
  mia:     {hair: 'bob',   hairColor: '#3a2a24', top: 'sweater', topColor: '#8a6fb8', pants: '#2a2f4a', blush: true},
  ben:     {hair: 'short', hairColor: '#c9792e', top: 'hoodie',  topColor: '#7c5aa6', pants: '#2c3a63'},
  rae:     {hair: 'pony',  hairColor: '#5c3b2a', top: 'shirt',   topColor: '#c9a24a', pants: '#2a2f4a', blush: true},
};
export const EXTRA_KEYS = ['sam', 'lia', 'dev', 'mia', 'ben', 'rae', 'kai', 'nora', 'hana'];
