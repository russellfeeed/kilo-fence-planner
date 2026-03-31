import {
  FenceElement,
  PostLength,
  PostMounting,
  PostSize,
  PanelHeight,
  PANEL_PRICES,
  CUSTOM_PANEL_PRICE,
  GATE_PRICES,
  POST_PRICE,
  BOLT_DOWN_ANCHOR_PRICE,
  STANDARD_PANEL_WIDTH,
  WallFixedEnds,
  calcAutoPostLength,
  getAdjacentActualHeights,
} from "./fence-types";

export interface MaterialItem {
  name: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export function computeMaterials(
  elements: FenceElement[],
  postSize: PostSize,
  postMounting: PostMounting,
  postLengthOverrides: Record<number, PostLength>,
  wallFixedEnds: WallFixedEnds
): MaterialItem[] {
  const postCount = elements.length + 1;

  // Compute post lengths
  const postLengths: PostLength[] = Array.from({ length: postCount }, (_, i) => {
    if (postLengthOverrides[i] !== undefined) return postLengthOverrides[i];
    const heights = getAdjacentActualHeights(elements, i);
    if (heights.length === 0) return postMounting === "sunken" ? 1800 : 1200;
    return calcAutoPostLength(heights, postMounting);
  });

  // Group posts by length
  const postGroups: Record<PostLength, number> = {} as Record<PostLength, number>;
  for (const len of postLengths) {
    postGroups[len] = (postGroups[len] || 0) + 1;
  }

  // Group standard panels by height
  const standardPanels: Record<PanelHeight, number> = {} as Record<PanelHeight, number>;
  // Group custom panels by height+width
  const customPanels: Record<string, { height: PanelHeight; width: number; qty: number }> = {};
  // Group gates by height
  const gates: Record<PanelHeight, number> = {} as Record<PanelHeight, number>;

  for (const el of elements) {
    if (el.type === "panel") {
      if (el.width === STANDARD_PANEL_WIDTH) {
        standardPanels[el.height] = (standardPanels[el.height] || 0) + 1;
      } else {
        const key = `${el.height}_${el.width}`;
        if (!customPanels[key]) {
          customPanels[key] = { height: el.height, width: el.width, qty: 0 };
        }
        customPanels[key].qty++;
      }
    } else {
      gates[el.height] = (gates[el.height] || 0) + 1;
    }
  }

  const items: MaterialItem[] = [];

  // Posts
  for (const [len, qty] of Object.entries(postGroups) as [string, number][]) {
    items.push({
      name: `Fence Post ${postSize}×${postSize}mm × ${len}mm`,
      qty,
      unitPrice: POST_PRICE,
      subtotal: qty * POST_PRICE,
    });
  }

  // Standard panels
  for (const [height, qty] of Object.entries(standardPanels) as [string, number][]) {
    const h = Number(height) as PanelHeight;
    const price = PANEL_PRICES[h];
    items.push({
      name: `Elite Slatted Panel ${h}mm (1800mm wide)`,
      qty,
      unitPrice: price,
      subtotal: qty * price,
    });
  }

  // Custom panels
  for (const cp of Object.values(customPanels)) {
    items.push({
      name: `Elite Slatted Panel ${cp.height}mm (Made to Measure - ${cp.width}mm wide)`,
      qty: cp.qty,
      unitPrice: CUSTOM_PANEL_PRICE,
      subtotal: cp.qty * CUSTOM_PANEL_PRICE,
    });
  }

  // Gates
  for (const [height, qty] of Object.entries(gates) as [string, number][]) {
    const h = Number(height) as PanelHeight;
    const price = GATE_PRICES[h];
    const isMtm = h !== 1800;
    items.push({
      name: `Elite Slatted Gate ${h}mm (900mm wide)${isMtm ? " - Made to Measure" : ""}`,
      qty,
      unitPrice: price,
      subtotal: qty * price,
    });
  }

  // Bolt-down anchors
  if (postMounting === "bolt-down") {
    let anchors = postCount;
    if (wallFixedEnds.start) anchors--;
    if (wallFixedEnds.end) anchors--;
    if (anchors > 0) {
      items.push({
        name:
          postSize === 100
            ? "Bolt Down Anchor 93×93mm (ModBlox UniSleeve)"
            : "Bolt Down Anchor 80×80mm (for 90×90 posts)",
        qty: anchors,
        unitPrice: BOLT_DOWN_ANCHOR_PRICE,
        subtotal: anchors * BOLT_DOWN_ANCHOR_PRICE,
      });
    }
  }

  return items;
}
