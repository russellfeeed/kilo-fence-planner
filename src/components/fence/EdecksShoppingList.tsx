"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import {
  FenceElement,
  PostLength,
  PostMounting,
  PostSize,
  PanelHeight,
  WallFixedEnds,
  PANEL_PRICES,
  CUSTOM_PANEL_PRICE,
  GATE_PRICES,
  POST_PRICE,
  BOLT_DOWN_ANCHOR_PRICE,
  STANDARD_PANEL_WIDTH,
  EDECKS_URLS,
  getPostUrl,
  calcAutoPostLength,
  getAdjacentActualHeights,
} from "@/lib/fence-types";

interface ShoppingItem {
  name: string;
  qty: number;
  url: string | null;
}

interface EdecksShoppingListProps {
  elements: FenceElement[];
  postSize: PostSize;
  postMounting: PostMounting;
  postLengthOverrides: Record<number, PostLength>;
  wallFixedEnds: WallFixedEnds;
}

export function EdecksShoppingList({
  elements,
  postSize,
  postMounting,
  postLengthOverrides,
  wallFixedEnds,
}: EdecksShoppingListProps) {
  const postCount = elements.length + 1;

  // Post lengths
  const postLengths: PostLength[] = Array.from({ length: postCount }, (_, i) => {
    if (postLengthOverrides[i] !== undefined) return postLengthOverrides[i];
    const heights = getAdjacentActualHeights(elements, i);
    if (heights.length === 0) return postMounting === "sunken" ? 1800 : 1200;
    return calcAutoPostLength(heights, postMounting);
  });

  const postGroups: Record<PostLength, number> = {} as Record<PostLength, number>;
  for (const len of postLengths) {
    postGroups[len] = (postGroups[len] || 0) + 1;
  }

  const standardPanels: Record<PanelHeight, number> = {} as Record<PanelHeight, number>;
  const customPanels: Record<string, { height: PanelHeight; width: number; qty: number }> = {};
  const gateGroups: Record<PanelHeight, number> = {} as Record<PanelHeight, number>;

  for (const el of elements) {
    if (el.type === "panel") {
      if (el.width === STANDARD_PANEL_WIDTH) {
        standardPanels[el.height] = (standardPanels[el.height] || 0) + 1;
      } else {
        const key = `${el.height}_${el.width}`;
        if (!customPanels[key]) customPanels[key] = { height: el.height, width: el.width, qty: 0 };
        customPanels[key].qty++;
      }
    } else {
      gateGroups[el.height] = (gateGroups[el.height] || 0) + 1;
    }
  }

  const items: ShoppingItem[] = [];

  // Posts
  for (const [len, qty] of Object.entries(postGroups) as [string, number][]) {
    const l = Number(len) as PostLength;
    items.push({
      name: `Fence Post ${postSize}×${postSize}mm × ${l}mm`,
      qty,
      url: getPostUrl(postSize, l),
    });
  }

  // Standard panels
  for (const [height, qty] of Object.entries(standardPanels) as [string, number][]) {
    const h = Number(height) as PanelHeight;
    const urlMap: Record<PanelHeight, string> = {
      1800: EDECKS_URLS.panel1800,
      1500: EDECKS_URLS.panel1500,
      1200: EDECKS_URLS.panel1200,
    };
    items.push({
      name: `Elite Slatted Panel ${h}mm (1800mm wide)`,
      qty,
      url: urlMap[h],
    });
  }

  // Custom panels
  for (const cp of Object.values(customPanels)) {
    items.push({
      name: `Elite Slatted Panel ${cp.height}mm (Made to Measure - ${cp.width}mm wide)`,
      qty: cp.qty,
      url: EDECKS_URLS.panelCustom,
    });
  }

  // Gates
  for (const [height, qty] of Object.entries(gateGroups) as [string, number][]) {
    const h = Number(height) as PanelHeight;
    const isMtm = h !== 1800;
    items.push({
      name: `Elite Slatted Gate ${h}mm (900mm wide)${isMtm ? " - Made to Measure" : ""}`,
      qty,
      url: isMtm ? null : EDECKS_URLS.gate1800,
    });
  }

  // Anchors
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
        url: EDECKS_URLS.boltDownAnchor,
      });
    }
  }

  if (elements.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">eDecks Shopping List</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-400">No elements added yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">eDecks Shopping List</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="w-12 text-center">Qty</TableHead>
              <TableHead className="w-36 text-center">Link</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item, idx) => (
              <TableRow key={idx}>
                <TableCell className="text-sm">{item.name}</TableCell>
                <TableCell className="text-center text-sm">{item.qty}</TableCell>
                <TableCell className="text-center">
                  {item.url ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1"
                      onClick={() => window.open(item.url!, "_blank")}
                    >
                      <ExternalLink className="h-3 w-3" />
                      View on eDecks
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-400">Contact eDecks</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
