import {
  FenceElement,
  PanelHeight,
  PostSize,
  STANDARD_PANEL_WIDTH,
  MIN_PANEL_WIDTH,
  GATE_WIDTH,
  generateId,
} from "./fence-types";

export function autoFillRun(
  totalLength: number,
  defaultHeight: PanelHeight,
  existingElements: FenceElement[],
  postSize: PostSize
): FenceElement[] {
  const pw: number = postSize;
  const gates = existingElements.filter((e) => e.type === "gate");

  if (gates.length === 0) {
    return fillWithPanels(totalLength, defaultHeight, pw);
  }

  // Calculate total space consumed by gates
  const gateSpace = gates.reduce((s, g) => s + g.width + pw, 0);
  const panelSpace = totalLength - gateSpace - pw; // total space for panels (minus leading post)

  // Fill panel space
  const panels = fillWithPanels(panelSpace + pw, defaultHeight, pw); // fillWithPanels needs leading post

  // Distribute gates at proportional positions
  // Simple approach: intersperse gates evenly among panels
  const result: FenceElement[] = [];
  const panelCount = panels.length;
  const gateCount = gates.length;
  const totalItems = panelCount + gateCount;
  let panelIdx = 0;
  let gateIdx = 0;

  for (let i = 0; i < totalItems; i++) {
    const panelsLeft = panelCount - panelIdx;
    const gatesLeft = gateCount - gateIdx;
    const itemsLeft = panelsLeft + gatesLeft;
    // place gate at proportional position
    const gateThreshold = gateIdx < gateCount ? (gateIdx + 1) / (gateCount + 1) : 1;
    const progress = (i + 1) / totalItems;

    if (gateIdx < gateCount && (panelIdx >= panelCount || progress >= gateThreshold) && itemsLeft > 0) {
      result.push({ ...gates[gateIdx], id: generateId() });
      gateIdx++;
    } else if (panelIdx < panelCount) {
      result.push(panels[panelIdx]);
      panelIdx++;
    } else if (gateIdx < gateCount) {
      result.push({ ...gates[gateIdx], id: generateId() });
      gateIdx++;
    }
  }

  return result;
}

function fillWithPanels(
  totalLength: number,
  height: PanelHeight,
  pw: number
): FenceElement[] {
  const panels: FenceElement[] = [];
  let remaining = totalLength - pw; // subtract leading post

  while (remaining >= STANDARD_PANEL_WIDTH + pw) {
    panels.push({
      id: generateId(),
      type: "panel",
      height,
      width: STANDARD_PANEL_WIDTH,
    });
    remaining -= STANDARD_PANEL_WIDTH + pw;
  }

  if (remaining >= MIN_PANEL_WIDTH + pw) {
    panels.push({
      id: generateId(),
      type: "panel",
      height,
      width: remaining - pw,
    });
  }

  return panels;
}
