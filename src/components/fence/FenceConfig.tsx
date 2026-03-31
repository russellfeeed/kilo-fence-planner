"use client";

import React, { useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  Scissors,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FenceElement,
  PanelHeight,
  PostMounting,
  PostSize,
  PANEL_HEIGHTS,
  STANDARD_PANEL_WIDTH,
  GATE_WIDTH,
  MIN_PANEL_WIDTH,
  WallFixedEnds,
  generateId,
  getGateHeightLabel,
  calcTotalRunLength,
} from "@/lib/fence-types";
import { autoFillRun } from "@/lib/autofill";

interface FenceConfigProps {
  elements: FenceElement[];
  selectedId: string | null;
  postMounting: PostMounting;
  postSize: PostSize;
  runLength: string;
  wallFixedEnds: WallFixedEnds;
  onElementsChange: (elements: FenceElement[]) => void;
  onSelectedIdChange: (id: string | null) => void;
  onPostMountingChange: (m: PostMounting) => void;
  onPostSizeChange: (s: PostSize) => void;
  onRunLengthChange: (v: string) => void;
  onWallFixedEndsChange: (w: WallFixedEnds) => void;
  defaultHeight: PanelHeight;
  onDefaultHeightChange: (h: PanelHeight) => void;
}

export function FenceConfig({
  elements,
  selectedId,
  postMounting,
  postSize,
  runLength,
  wallFixedEnds,
  onElementsChange,
  onSelectedIdChange,
  onPostMountingChange,
  onPostSizeChange,
  onRunLengthChange,
  onWallFixedEndsChange,
  defaultHeight,
  onDefaultHeightChange,
}: FenceConfigProps) {
  const totalRun = calcTotalRunLength(elements, postSize);

  function handleAutoFill() {
    const total = parseInt(runLength, 10);
    if (!total || total <= 0) return;
    const filled = autoFillRun(total, defaultHeight, elements, postSize);
    onElementsChange(filled);
  }

  function handleAddPanel() {
    onElementsChange([
      ...elements,
      { id: generateId(), type: "panel", height: defaultHeight, width: STANDARD_PANEL_WIDTH },
    ]);
  }

  function handleAddGate() {
    onElementsChange([
      ...elements,
      { id: generateId(), type: "gate", height: defaultHeight, width: GATE_WIDTH },
    ]);
  }

  function handleMoveUp(idx: number) {
    if (idx === 0) return;
    const next = [...elements];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    onElementsChange(next);
  }

  function handleMoveDown(idx: number) {
    if (idx === elements.length - 1) return;
    const next = [...elements];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    onElementsChange(next);
  }

  function handleSplit(idx: number) {
    const el = elements[idx];
    if (el.type !== "panel" || el.width < 600) return;
    const half = Math.round(el.width / 2);
    const rest = el.width - half;
    const next = [...elements];
    next.splice(idx, 1,
      { ...el, id: generateId(), width: half },
      { ...el, id: generateId(), width: rest }
    );
    onElementsChange(next);
  }

  function handleInsertGate(idx: number) {
    const next = [...elements];
    next.splice(idx + 1, 0, {
      id: generateId(),
      type: "gate",
      height: defaultHeight,
      width: GATE_WIDTH,
    });
    onElementsChange(next);
  }

  function handleDelete(idx: number) {
    const next = elements.filter((_, i) => i !== idx);
    onElementsChange(next);
  }

  function handleHeightChange(idx: number, h: PanelHeight) {
    const next = [...elements];
    next[idx] = { ...next[idx], height: h };
    onElementsChange(next);
  }

  function handleWidthCommit(idx: number, raw: string) {
    const v = parseInt(raw, 10);
    if (!v || v < MIN_PANEL_WIDTH) return; // revert via key
    const next = [...elements];
    next[idx] = { ...next[idx], width: v };
    onElementsChange(next);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Run Configuration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Settings */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Total Length (mm)</Label>
            <Input
              type="number"
              value={runLength}
              onChange={(e) => onRunLengthChange(e.target.value)}
              placeholder="e.g. 9000"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Default Height</Label>
            <Select
              value={String(defaultHeight)}
              onValueChange={(v) => onDefaultHeightChange(Number(v) as PanelHeight)}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PANEL_HEIGHTS.map((h) => (
                  <SelectItem key={h} value={String(h)}>{h}mm</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Post Mounting</Label>
            <Select
              value={postMounting}
              onValueChange={(v) => onPostMountingChange(v as PostMounting)}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sunken">Sunken</SelectItem>
                <SelectItem value="bolt-down">Bolt-down</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Post Size</Label>
            <Select
              value={String(postSize)}
              onValueChange={(v) => onPostSizeChange(Number(v) as PostSize)}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="100">100×100mm</SelectItem>
                <SelectItem value="90">90×90mm</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Wall-fixed ends (bolt-down only) */}
        {postMounting === "bolt-down" && (
          <div className="space-y-2 rounded-md border p-3 bg-slate-50">
            <Label className="text-xs font-semibold">Wall-fixed ends (no anchor)</Label>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="wf-start"
                  checked={wallFixedEnds.start}
                  onCheckedChange={(c) =>
                    onWallFixedEndsChange({ ...wallFixedEnds, start: !!c })
                  }
                />
                <Label htmlFor="wf-start" className="text-xs">First post</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="wf-end"
                  checked={wallFixedEnds.end}
                  onCheckedChange={(c) =>
                    onWallFixedEndsChange({ ...wallFixedEnds, end: !!c })
                  }
                />
                <Label htmlFor="wf-end" className="text-xs">Last post</Label>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={handleAutoFill} className="flex-1">
            Auto-fill
          </Button>
          <Button size="sm" variant="outline" onClick={handleAddPanel} className="flex-1">
            + Panel
          </Button>
          <Button size="sm" variant="outline" onClick={handleAddGate} className="flex-1">
            + Gate
          </Button>
        </div>

        {/* Total run display */}
        {elements.length > 0 && (
          <p className="text-xs text-slate-500">
            Calculated run: <span className="font-semibold text-slate-700">{totalRun.toLocaleString()}mm</span>
          </p>
        )}

        {/* Run Sequence */}
        <div className="space-y-1 max-h-96 overflow-y-auto pr-1">
          {elements.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-4">
              No elements. Use Auto-fill or add panels/gates.
            </p>
          )}
          {elements.map((el, idx) => (
            <RunRow
              key={el.id}
              el={el}
              idx={idx}
              total={elements.length}
              selected={selectedId === el.id}
              onSelect={() => onSelectedIdChange(selectedId === el.id ? null : el.id)}
              onMoveUp={() => handleMoveUp(idx)}
              onMoveDown={() => handleMoveDown(idx)}
              onSplit={() => handleSplit(idx)}
              onInsertGate={() => handleInsertGate(idx)}
              onDelete={() => handleDelete(idx)}
              onHeightChange={(h) => handleHeightChange(idx, h)}
              onWidthCommit={(v) => handleWidthCommit(idx, v)}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface RunRowProps {
  el: FenceElement;
  idx: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSplit: () => void;
  onInsertGate: () => void;
  onDelete: () => void;
  onHeightChange: (h: PanelHeight) => void;
  onWidthCommit: (v: string) => void;
}

function RunRow({
  el,
  idx,
  total,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onSplit,
  onInsertGate,
  onDelete,
  onHeightChange,
  onWidthCommit,
}: RunRowProps) {
  const [localWidth, setLocalWidth] = useState(String(el.width));

  // Sync if width changes externally (e.g. drag)
  React.useEffect(() => {
    setLocalWidth(String(el.width));
  }, [el.width]);

  return (
    <div
      className={`flex items-center gap-1.5 rounded-md border p-1.5 cursor-pointer transition-colors ${
        selected ? "border-yellow-400 bg-yellow-50" : "hover:bg-slate-50"
      }`}
      onClick={onSelect}
    >
      <span className="text-xs text-slate-400 w-5 shrink-0 text-center">{idx + 1}</span>

      <Badge variant={el.type === "gate" ? "destructive" : "secondary"} className="text-xs shrink-0">
        {el.type === "gate" ? "Gate" : "Panel"}
      </Badge>

      {/* Height dropdown */}
      <div onClick={(e) => e.stopPropagation()} className="w-28 shrink-0">
        <Select
          value={String(el.height)}
          onValueChange={(v) => onHeightChange(Number(v) as PanelHeight)}
        >
          <SelectTrigger className="h-7 text-xs px-1.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PANEL_HEIGHTS.map((h) => (
              <SelectItem key={h} value={String(h)}>
                {el.type === "gate" ? getGateHeightLabel(h) : `${h}mm`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Width */}
      {el.type === "panel" ? (
        <div onClick={(e) => e.stopPropagation()} className="w-20 shrink-0">
          <Input
            type="number"
            value={localWidth}
            onChange={(e) => setLocalWidth(e.target.value)}
            onBlur={() => onWidthCommit(localWidth)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onWidthCommit(localWidth);
              if (e.key === "Escape") setLocalWidth(String(el.width));
            }}
            className="h-7 text-xs px-1.5"
            min={MIN_PANEL_WIDTH}
          />
        </div>
      ) : (
        <span className="text-xs text-slate-500 w-20 shrink-0 text-center">900mm</span>
      )}

      {/* Action buttons */}
      <div className="flex gap-0.5 ml-auto" onClick={(e) => e.stopPropagation()}>
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={onMoveUp}
          disabled={idx === 0}
          title="Move up"
        >
          <ChevronUp className="h-3 w-3" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={onMoveDown}
          disabled={idx === total - 1}
          title="Move down"
        >
          <ChevronDown className="h-3 w-3" />
        </Button>
        {el.type === "panel" && (
          <>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onClick={onSplit}
              disabled={el.width < 600}
              title="Split panel"
            >
              <Scissors className="h-3 w-3" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onClick={onInsertGate}
              title="Insert gate after"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6 text-red-500 hover:text-red-700 hover:bg-red-50"
          onClick={onDelete}
          title="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
