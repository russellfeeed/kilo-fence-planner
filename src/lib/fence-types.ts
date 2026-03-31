export type PostSize = 100 | 90;
export type PostMounting = "sunken" | "bolt-down";
export type PanelHeight = 1800 | 1500 | 1200;
export type PostLength = 1200 | 1800 | 2100 | 2400;

export type FenceElement = {
  id: string;
  type: "panel" | "gate";
  height: PanelHeight;
  width: number; // 1800 for standard panel, 900 for gate, or custom
};

export type WallFixedEnds = {
  start: boolean;
  end: boolean;
};

export type AppState = {
  elements: FenceElement[];
  selectedId: string | null;
  postMounting: PostMounting;
  postSize: PostSize;
  hidePrices: boolean;
  postLengthOverrides: Record<number, PostLength>;
  runLength: string;
  wallFixedEnds: WallFixedEnds;
};

// ---- Product constants ----

export const PANEL_HEIGHTS: PanelHeight[] = [1800, 1500, 1200];
export const POST_LENGTHS: PostLength[] = [1200, 1800, 2100, 2400];

export const PANEL_ACTUAL_HEIGHT: Record<PanelHeight, number> = {
  1800: 1820,
  1500: 1520,
  1200: 1220,
};

export const PANEL_PRICES: Record<PanelHeight, number> = {
  1800: 73.52,
  1500: 57.97,
  1200: 48.31,
};

export const CUSTOM_PANEL_PRICE = 102.93;
export const STANDARD_PANEL_WIDTH = 1800;
export const MIN_PANEL_WIDTH = 300;

export const GATE_WIDTH = 900;

export const GATE_ACTUAL_HEIGHT: Record<PanelHeight, number> = {
  1800: 1830,
  1500: 1530,
  1200: 1230,
};

export const GATE_PRICES: Record<PanelHeight, number> = {
  1800: 63.01,
  1500: 55.0,
  1200: 48.0,
};

export const POST_PRICE = 12.5;
export const BOLT_DOWN_ANCHOR_PRICE = 11.23;
export const SUNKEN_BURIAL_DEPTH = 600;

// ---- eDecks URLs ----

const BASE = "https://www.edecks.co.uk";

export const EDECKS_URLS = {
  panel1800: `${BASE}/products/34080/31/1255/0/Green---Elite-Slatted-PSE-Fence-Panel-(1-8m-x-1-820m)`,
  panel1500: `${BASE}/products/34145/31/1255/0/green---elite-slatted-pse-fence-panel-(1-8m-x-1-520m)`,
  panel1200: `${BASE}/products/34144/31/1255/0/Green---Elite-Slatted-PSE-Fence-Panel-(1-8m-x-1-220m)`,
  panelCustom: `${BASE}/products/34156/31/1255/0/green---elite-slatted-pse-fence-panel-(made-to-measure)`,
  gate1800: `${BASE}/products/44575/162/122/0/Green---Elite-Slatted-PSE-Gate-(1830mm-x-900mm)`,
  post100x1200: `${BASE}/products/222/14/31/0/100mm-x-100mm-(4-x-4)-pressure-treated-fence-post-1200mm`,
  post100x1800: `${BASE}/products/199/14/31/0/Green---Fence-Posts-4x4-(1800mm)`,
  post100x2100: `${BASE}/products/200/14/31/0/Green---Fence-Posts-4x4-(2100mm)`,
  post100x2400: `${BASE}/products/201/14/31/0/100mm-x-100mm-(4-x-4)-pressure-treated-fence-post-2400mm`,
  post90x1800: `${BASE}/products/199/14/31/0/Green---Fence-Posts-4x4-(1800mm)`,
  post90x2100: `${BASE}/products/200/14/31/0/Green---Fence-Posts-4x4-(2100mm)`,
  post90x2400: `${BASE}/products/201/14/31/0/100mm-x-100mm-(4-x-4)-pressure-treated-fence-post-2400mm`,
  boltDownAnchor: `${BASE}/products/12718/43/145/0/Bolt-Down-Anchor-(95mm-x-95mm)`,
};

export function getPostUrl(size: PostSize, length: PostLength): string | null {
  if (size === 100) {
    const map: Record<PostLength, string> = {
      1200: EDECKS_URLS.post100x1200,
      1800: EDECKS_URLS.post100x1800,
      2100: EDECKS_URLS.post100x2100,
      2400: EDECKS_URLS.post100x2400,
    };
    return map[length];
  } else {
    if (length === 1200) return null; // no 1200 for 90x90
    const map: Record<PostLength, string | null> = {
      1200: null,
      1800: EDECKS_URLS.post90x1800,
      2100: EDECKS_URLS.post90x2100,
      2400: EDECKS_URLS.post90x2400,
    };
    return map[length];
  }
}

// ---- Helpers ----

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function isStandardPanel(el: FenceElement): boolean {
  return el.type === "panel" && el.width === STANDARD_PANEL_WIDTH;
}

export function isCustomPanel(el: FenceElement): boolean {
  return el.type === "panel" && el.width !== STANDARD_PANEL_WIDTH;
}

export function getElementActualHeight(el: FenceElement): number {
  if (el.type === "panel") return PANEL_ACTUAL_HEIGHT[el.height];
  return GATE_ACTUAL_HEIGHT[el.height];
}

export function getElementPrice(el: FenceElement): number {
  if (el.type === "gate") return GATE_PRICES[el.height];
  if (isCustomPanel(el)) return CUSTOM_PANEL_PRICE;
  return PANEL_PRICES[el.height];
}

/** Calculate shortest post length that accommodates adjacent elements */
export function calcAutoPostLength(
  adjacentActualHeights: number[],
  mounting: PostMounting
): PostLength {
  const maxHeight = Math.max(...adjacentActualHeights, 0);
  const required = mounting === "sunken" ? maxHeight + SUNKEN_BURIAL_DEPTH : maxHeight;
  const lengths: PostLength[] = [1200, 1800, 2100, 2400];
  return lengths.find((l) => l >= required) ?? 2400;
}

/** Actual heights of elements adjacent to post at index i */
export function getAdjacentActualHeights(elements: FenceElement[], postIndex: number): number[] {
  const heights: number[] = [];
  if (postIndex > 0) heights.push(getElementActualHeight(elements[postIndex - 1]));
  if (postIndex < elements.length) heights.push(getElementActualHeight(elements[postIndex]));
  return heights;
}

export function calcTotalRunLength(elements: FenceElement[], postSize: PostSize): number {
  const pw: number = postSize;
  return elements.reduce((sum: number, el: FenceElement) => sum + el.width + pw, pw);
}

export function getGateHeightLabel(h: PanelHeight): string {
  if (h === 1800) return `${h}mm`;
  return `${h}mm — Made to Measure`;
}
