"use client";

import React, { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { FenceConfig } from "@/components/fence/FenceConfig";
import { PostLengths } from "@/components/fence/PostLengths";
import { FenceElevation } from "@/components/fence/FenceElevation";
import { MaterialsList } from "@/components/fence/MaterialsList";
import { EdecksShoppingList } from "@/components/fence/EdecksShoppingList";
import { ExportPdfButton } from "@/components/fence/ExportPdfButton";
import { SaveLoadButtons } from "@/components/fence/SaveLoadButtons";
import { Toaster } from "@/components/ui/toaster";
import {
  FenceElement,
  PanelHeight,
  PostLength,
  PostMounting,
  PostSize,
  WallFixedEnds,
} from "@/lib/fence-types";

export default function Home() {
  const [elements, setElements] = useState<FenceElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [postMounting, setPostMounting] = useState<PostMounting>("sunken");
  const [postSize, setPostSize] = useState<PostSize>(100);
  const [hidePrices, setHidePrices] = useState(false);
  const [postLengthOverrides, setPostLengthOverrides] = useState<Record<number, PostLength>>({});
  const [runLength, setRunLength] = useState("");
  const [wallFixedEnds, setWallFixedEnds] = useState<WallFixedEnds>({ start: false, end: false });
  const [defaultHeight, setDefaultHeight] = useState<PanelHeight>(1800);

  // When elements change, clean up overrides for non-existent post indices
  function handleElementsChange(newElements: FenceElement[]) {
    setElements(newElements);
    const maxIdx = newElements.length; // posts: 0..newElements.length
    setPostLengthOverrides((prev) => {
      const next: Record<number, PostLength> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (Number(k) <= maxIdx) next[Number(k)] = v;
      }
      return next;
    });
  }

  function handleLoad(state: {
    elements: FenceElement[];
    postMounting: PostMounting;
    postSize: PostSize;
    wallFixedEnds: WallFixedEnds;
    postLengthOverrides: Record<number, PostLength>;
    totalLength: string;
  }) {
    setElements(state.elements);
    setPostMounting(state.postMounting);
    setPostSize(state.postSize);
    setWallFixedEnds(state.wallFixedEnds);
    setPostLengthOverrides(state.postLengthOverrides);
    setRunLength(state.totalLength);
    setSelectedId(null);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Fence Run Designer</h1>
            <p className="text-xs text-slate-500 leading-tight">
              Elite Slatted PSE Panels &amp; Gates — Front Elevation Planner
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Checkbox
                id="hide-prices"
                checked={hidePrices}
                onCheckedChange={(c) => setHidePrices(!!c)}
              />
              <Label htmlFor="hide-prices" className="text-sm cursor-pointer">
                Hide Prices
              </Label>
            </div>
            <SaveLoadButtons
              elements={elements}
              postMounting={postMounting}
              postSize={postSize}
              wallFixedEnds={wallFixedEnds}
              postLengthOverrides={postLengthOverrides}
              totalLength={runLength}
              onLoad={handleLoad}
            />
            <ExportPdfButton
              elements={elements}
              postSize={postSize}
              postMounting={postMounting}
              postLengthOverrides={postLengthOverrides}
              wallFixedEnds={wallFixedEnds}
              hidePrices={hidePrices}
            />
          </div>
        </div>
      </header>

      {/* Main layout */}
      <div className="max-w-screen-2xl mx-auto px-4 py-4 flex flex-col lg:flex-row gap-4">
        {/* Left sidebar */}
        <aside className="w-full lg:w-96 shrink-0 space-y-4">
          <FenceConfig
            elements={elements}
            selectedId={selectedId}
            postMounting={postMounting}
            postSize={postSize}
            runLength={runLength}
            wallFixedEnds={wallFixedEnds}
            onElementsChange={handleElementsChange}
            onSelectedIdChange={setSelectedId}
            onPostMountingChange={setPostMounting}
            onPostSizeChange={setPostSize}
            onRunLengthChange={setRunLength}
            onWallFixedEndsChange={setWallFixedEnds}
            defaultHeight={defaultHeight}
            onDefaultHeightChange={setDefaultHeight}
          />
          <PostLengths
            elements={elements}
            postMounting={postMounting}
            postSize={postSize}
            overrides={postLengthOverrides}
            onOverridesChange={setPostLengthOverrides}
          />
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 space-y-4">
          {/* SVG Elevation */}
          <div>
            <h2 className="text-sm font-semibold text-slate-700 mb-2">Front Elevation</h2>
            <FenceElevation
              elements={elements}
              selectedId={selectedId}
              postMounting={postMounting}
              postSize={postSize}
              wallFixedEnds={wallFixedEnds}
              postLengthOverrides={postLengthOverrides}
              hidePrices={hidePrices}
              onSelectElement={setSelectedId}
              onElementsChange={handleElementsChange}
            />
          </div>

          {/* Materials List */}
          <MaterialsList
            elements={elements}
            postSize={postSize}
            postMounting={postMounting}
            postLengthOverrides={postLengthOverrides}
            wallFixedEnds={wallFixedEnds}
            hidePrices={hidePrices}
          />

          {/* eDecks Shopping List */}
          <EdecksShoppingList
            elements={elements}
            postSize={postSize}
            postMounting={postMounting}
            postLengthOverrides={postLengthOverrides}
            wallFixedEnds={wallFixedEnds}
          />
        </main>
      </div>

      <Toaster />
    </div>
  );
}
