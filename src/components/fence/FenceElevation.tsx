"use client";

import React, { useRef, useCallback } from "react";
import {
  FenceElement,
  PostLength,
  PostMounting,
  PostSize,
  WallFixedEnds,
  SUNKEN_BURIAL_DEPTH,
  getElementActualHeight,
  getElementPrice,
  isCustomPanel,
  calcAutoPostLength,
  getAdjacentActualHeights,
  MIN_PANEL_WIDTH,
} from "@/lib/fence-types";

const SCALE = 0.12; // mm to px
const POST_COLOR = "hsl(35 40% 35%)";
const SLAT_COLOR = "hsl(45 35% 72%)";
const BATTEN_COLOR = "hsl(40 25% 62%)";
const SLAT_STROKE = "hsl(40 30% 60%)";
const GROUND_COLOR = "#6b5a3e";
const HATCH_COLOR = "#8b7355";
const ANCHOR_COLOR = "#888";

interface FenceElevationProps {
  elements: FenceElement[];
  selectedId: string | null;
  postMounting: PostMounting;
  postSize: PostSize;
  wallFixedEnds: WallFixedEnds;
  postLengthOverrides: Record<number, PostLength>;
  hidePrices: boolean;
  onSelectElement: (id: string | null) => void;
  onElementsChange: (elements: FenceElement[]) => void;
}

export function FenceElevation({
  elements,
  selectedId,
  postMounting,
  postSize,
  wallFixedEnds,
  postLengthOverrides,
  hidePrices,
  onSelectElement,
  onElementsChange,
}: FenceElevationProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragState = useRef<{
    postIndex: number;
    startX: number;
    leftIdx: number;
    rightIdx: number;
    leftOrigW: number;
    rightOrigW: number;
  } | null>(null);

  const pw: number = postSize;
  const postCount = elements.length + 1;

  // Compute post lengths
  function getPostLength(idx: number): PostLength {
    if (postLengthOverrides[idx] !== undefined) return postLengthOverrides[idx];
    const heights = getAdjacentActualHeights(elements, idx);
    if (heights.length === 0) return postMounting === "sunken" ? 1800 : 1200;
    return calcAutoPostLength(heights, postMounting);
  }

  // Tallest adjacent actual height for a post
  function getTallestAdjacentHeight(idx: number): number {
    const heights = getAdjacentActualHeights(elements, idx);
    return heights.length ? Math.max(...heights) : 0;
  }

  const maxActualHeight = elements.length > 0
    ? Math.max(...elements.map(getElementActualHeight))
    : 1820;

  // Layout
  const burialDepth = postMounting === "sunken" ? SUNKEN_BURIAL_DEPTH : 0;
  const anchorHeight = postMounting === "bolt-down" ? 80 : 0; // visual anchor plate height in mm
  const topPad = 80; // px above tallest element
  const groundY = topPad + maxActualHeight * SCALE;
  const belowGround = postMounting === "sunken" ? burialDepth * SCALE : anchorHeight * SCALE + 40;
  const svgH = groundY + belowGround + 80; // 80px for labels/dimension

  // Compute X positions
  // Each post at: offset cumulative
  const postX: number[] = [];
  let cursor = 0;
  postX.push(cursor + (pw / 2) * SCALE);
  cursor += pw * SCALE;
  for (const el of elements) {
    cursor += el.width * SCALE;
    postX.push(cursor + (pw / 2) * SCALE);
    cursor += pw * SCALE;
  }

  const totalWidth = cursor;
  const svgW = totalWidth + 60; // extra padding

  // Element X start positions (panel/gate left edge)
  const elX: number[] = [];
  let ex = pw * SCALE;
  for (const el of elements) {
    elX.push(ex);
    ex += el.width * SCALE + pw * SCALE;
  }

  // ---- Drag handling ----
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<SVGRectElement>, postIndex: number) => {
      const leftIdx = postIndex - 1;
      const rightIdx = postIndex;
      const leftEl = elements[leftIdx];
      const rightEl = elements[rightIdx];
      if (!leftEl || !rightEl) return;
      if (leftEl.type === "gate" || rightEl.type === "gate") return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragState.current = {
        postIndex,
        startX: e.clientX,
        leftIdx,
        rightIdx,
        leftOrigW: leftEl.width,
        rightOrigW: rightEl.width,
      };
    },
    [elements]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!dragState.current) return;
      const { startX, leftIdx, rightIdx, leftOrigW, rightOrigW } = dragState.current;
      const dx = (e.clientX - startX) / SCALE;
      let newLeft = Math.round(leftOrigW + dx);
      let newRight = Math.round(rightOrigW - dx);
      const total = leftOrigW + rightOrigW;
      if (newLeft < MIN_PANEL_WIDTH) {
        newLeft = MIN_PANEL_WIDTH;
        newRight = total - MIN_PANEL_WIDTH;
      }
      if (newRight < MIN_PANEL_WIDTH) {
        newRight = MIN_PANEL_WIDTH;
        newLeft = total - MIN_PANEL_WIDTH;
      }
      const next = [...elements];
      next[leftIdx] = { ...next[leftIdx], width: newLeft };
      next[rightIdx] = { ...next[rightIdx], width: newRight };
      onElementsChange(next);
    },
    [elements, onElementsChange]
  );

  const handlePointerUp = useCallback(() => {
    dragState.current = null;
  }, []);

  if (elements.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 border-2 border-dashed border-slate-200 rounded-lg text-slate-400 text-sm">
        Add panels or gates to see the elevation drawing
      </div>
    );
  }

  // ---- Render SVG elements ----
  const posts: React.ReactNode[] = [];
  const panels: React.ReactNode[] = [];
  const labels: React.ReactNode[] = [];

  // Posts
  for (let i = 0; i < postCount; i++) {
    const cx = postX[i];
    const postLeft = cx - (pw / 2) * SCALE;
    const postW = pw * SCALE;
    const postLen = getPostLength(i);
    const adjHeight = getTallestAdjacentHeight(i);
    const postTopH = Math.max(adjHeight, 100) * SCALE;
    const postTopY = groundY - postTopH;

    const isBoltDown = postMounting === "bolt-down";
    const isWallFixed =
      (i === 0 && wallFixedEnds.start) || (i === postCount - 1 && wallFixedEnds.end);
    const isStart = i === 0;
    const isEnd = i === postCount - 1;

    if (postMounting === "sunken") {
      // Post extends below ground
      const totalH = postLen * SCALE;
      const belowH = SUNKEN_BURIAL_DEPTH * SCALE;
      posts.push(
        <g key={`post-${i}`}>
          <rect
            x={postLeft}
            y={groundY - (totalH - belowH)}
            width={postW}
            height={totalH}
            fill={POST_COLOR}
            stroke="hsl(35 30% 25%)"
            strokeWidth={1}
          />
          {/* Underground hatch below ground */}
          {Array.from({ length: Math.floor(SUNKEN_BURIAL_DEPTH * SCALE / 8) }, (_, hi) => (
            <line
              key={hi}
              x1={postLeft}
              y1={groundY + hi * 8 + 4}
              x2={postLeft + postW}
              y2={groundY + hi * 8 + 4}
              stroke={HATCH_COLOR}
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.5}
            />
          ))}
        </g>
      );
    } else if (isBoltDown && isWallFixed) {
      // Wall-fixed: draw post + wall bracket indicator
      posts.push(
        <g key={`post-${i}`}>
          <rect x={postLeft} y={postTopY} width={postW} height={postTopH} fill={POST_COLOR} stroke="hsl(35 30% 25%)" strokeWidth={1} />
          {/* Dashed wall line */}
          <line
            x1={isStart ? postLeft - 12 : postLeft + postW + 12}
            y1={groundY - maxActualHeight * SCALE}
            x2={isStart ? postLeft - 12 : postLeft + postW + 12}
            y2={groundY + 30}
            stroke="#999"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          {/* Wall bracket */}
          <rect
            x={isStart ? postLeft - 16 : postLeft + postW + 4}
            y={postTopY + postTopH / 3}
            width={12}
            height={postTopH / 3}
            fill={ANCHOR_COLOR}
            rx={2}
          />
          {/* "Wall fixed" label */}
          <text
            x={isStart ? postLeft - 20 : postLeft + postW + 20}
            y={groundY + 20}
            fontSize={8}
            fill="#666"
            textAnchor={isStart ? "end" : "start"}
          >
            Wall fixed
          </text>
        </g>
      );
    } else if (isBoltDown) {
      // Normal bolt-down: post + anchor plate
      const anchorW = (pw + 30) * SCALE;
      const anchorH = 20;
      const anchorX = cx - anchorW / 2;
      posts.push(
        <g key={`post-${i}`}>
          <rect x={postLeft} y={postTopY} width={postW} height={postTopH} fill={POST_COLOR} stroke="hsl(35 30% 25%)" strokeWidth={1} />
          {/* Anchor plate base */}
          <rect x={anchorX} y={groundY} width={anchorW} height={anchorH} fill={ANCHOR_COLOR} rx={2} />
          {/* Bolt holes */}
          {[0.2, 0.8].map((frac, bi) => (
            <circle key={bi} cx={anchorX + anchorW * frac} cy={groundY + anchorH / 2} r={2.5} fill="#555" />
          ))}
        </g>
      );
    }

    // Draggable hit area on interior posts
    const isDraggable =
      i > 0 &&
      i < postCount - 1 &&
      elements[i - 1]?.type === "panel" &&
      elements[i]?.type === "panel";

    if (isDraggable) {
      posts.push(
        <rect
          key={`drag-${i}`}
          x={postLeft - 4}
          y={postTopY}
          width={postW + 8}
          height={postTopH}
          fill="transparent"
          style={{ cursor: "ew-resize" }}
          onPointerDown={(e) => handlePointerDown(e, i)}
        />
      );
    }
  }

  // Panels and gates
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const x = elX[i];
    const w = el.width * SCALE;
    const actualH = getElementActualHeight(el);
    const h = actualH * SCALE;
    const y = groundY - h;
    const price = getElementPrice(el);
    const isSelected = el.id === selectedId;
    const isCustom = isCustomPanel(el);

    const slatCount = Math.floor(actualH / 65);
    const slatH = 3;
    const gap = (h - slatCount * slatH) / (slatCount + 1);

    const slats: React.ReactNode[] = [];
    // Battens behind slats
    slats.push(
      <rect key="b1" x={x + w * 0.25 - 2} y={y} width={4} height={h} fill={BATTEN_COLOR} />,
      <rect key="b2" x={x + w * 0.75 - 2} y={y} width={4} height={h} fill={BATTEN_COLOR} />
    );
    for (let s = 0; s < slatCount; s++) {
      slats.push(
        <rect
          key={s}
          x={x}
          y={y + gap + s * (slatH + gap)}
          width={w}
          height={slatH}
          fill={SLAT_COLOR}
          stroke={SLAT_STROKE}
          strokeWidth={0.5}
        />
      );
    }

    // Gate swing arc
    const arc =
      el.type === "gate" ? (
        <path
          key="arc"
          d={`M ${x + w} ${y + h} Q ${x + w + w * 0.8} ${y + h * 0.4} ${x + w} ${y}`}
          fill="none"
          stroke="#aaa"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
      ) : null;

    panels.push(
      <g
        key={el.id}
        style={{ cursor: "pointer" }}
        onClick={() => onSelectElement(el.id === selectedId ? null : el.id)}
      >
        {/* Background */}
        <rect x={x} y={y} width={w} height={h} fill="hsl(45 20% 85%)" />
        {slats}
        {arc}
        {/* Selection border */}
        {isSelected && (
          <rect x={x} y={y} width={w} height={h} fill="none" stroke="gold" strokeWidth={3} />
        )}
        {/* Label above */}
        <text x={x + w / 2} y={y - 6} fontSize={9} textAnchor="middle" fill="#555">
          {el.type === "gate" ? "Gate" : isCustom ? "Custom Panel" : "Panel"}
        </text>
        {/* Height label left, rotated */}
        <text
          x={x + 4}
          y={y + h / 2}
          fontSize={8}
          fill="#666"
          transform={`rotate(-90, ${x + 4}, ${y + h / 2})`}
          textAnchor="middle"
        >
          {actualH}mm
        </text>
        {/* Width below */}
        <text x={x + w / 2} y={groundY + 14} fontSize={8} textAnchor="middle" fill="#777">
          {el.width}mm
        </text>
        {/* Price tooltip (title) */}
        {!hidePrices && (
          <title>
            {el.type === "gate" ? "Gate" : isCustom ? "Custom Panel" : "Panel"} — £{price.toFixed(2)}
          </title>
        )}
      </g>
    );
  }

  // Ground line
  const groundLine = (
    <line x1={0} y1={groundY} x2={svgW} y2={groundY} stroke={GROUND_COLOR} strokeWidth={2} />
  );

  // Underground hatch for sunken
  const undergroundLabel =
    postMounting === "bolt-down" ? (
      <text x={svgW / 2} y={groundY + 30} fontSize={9} textAnchor="middle" fill="#666">
        Bolt-down anchors
      </text>
    ) : null;

  // Total run dimension line
  const dimY = groundY + (postMounting === "sunken" ? burialDepth * SCALE + 20 : anchorHeight * SCALE + 50);
  const runLeft = postX[0] - (pw / 2) * SCALE;
  const runRight = postX[postCount - 1] + (pw / 2) * SCALE;
  const totalRunMm = elements.reduce((s: number, el: FenceElement) => s + el.width + pw, pw);

  const dimLine = (
    <g>
      <line x1={runLeft} y1={dimY} x2={runRight} y2={dimY} stroke="#555" strokeWidth={1} />
      <line x1={runLeft} y1={dimY - 5} x2={runLeft} y2={dimY + 5} stroke="#555" strokeWidth={1} />
      <line x1={runRight} y1={dimY - 5} x2={runRight} y2={dimY + 5} stroke="#555" strokeWidth={1} />
      {/* Arrows */}
      <polygon points={`${runLeft},${dimY} ${runLeft + 6},${dimY - 3} ${runLeft + 6},${dimY + 3}`} fill="#555" />
      <polygon points={`${runRight},${dimY} ${runRight - 6},${dimY - 3} ${runRight - 6},${dimY + 3}`} fill="#555" />
      <text x={(runLeft + runRight) / 2} y={dimY - 6} fontSize={10} textAnchor="middle" fill="#444" fontWeight="bold">
        {totalRunMm.toLocaleString()}mm total
      </text>
    </g>
  );

  return (
    <div className="overflow-x-auto border rounded-lg bg-white">
      <svg
        ref={svgRef}
        className="fence-elevation-svg"
        width={svgW}
        height={svgH}
        style={{ minWidth: svgW }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* Sky/background */}
        <rect x={0} y={0} width={svgW} height={groundY} fill="#f0f4f8" />
        {/* Underground fill for sunken */}
        {postMounting === "sunken" && (
          <rect x={0} y={groundY} width={svgW} height={burialDepth * SCALE + 20} fill="#d4c4a0" opacity={0.4} />
        )}
        {posts}
        {panels}
        {groundLine}
        {undergroundLabel}
        {dimLine}
      </svg>
    </div>
  );
}
