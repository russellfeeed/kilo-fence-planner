"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
  PostLength,
  PostMounting,
  PostSize,
  POST_LENGTHS,
  calcAutoPostLength,
  getAdjacentActualHeights,
} from "@/lib/fence-types";

interface PostLengthsProps {
  elements: FenceElement[];
  postMounting: PostMounting;
  postSize: PostSize;
  overrides: Record<number, PostLength>;
  onOverridesChange: (o: Record<number, PostLength>) => void;
}

export function PostLengths({
  elements,
  postMounting,
  postSize,
  overrides,
  onOverridesChange,
}: PostLengthsProps) {
  const postCount = elements.length + 1;

  function getAutoLength(idx: number): PostLength {
    const heights = getAdjacentActualHeights(elements, idx);
    if (heights.length === 0) {
      // standalone post — use minimum
      return postMounting === "sunken" ? 1800 : 1200;
    }
    return calcAutoPostLength(heights, postMounting);
  }

  function getPostLabel(idx: number): string {
    if (idx === 0) return "Before #1";
    if (idx === postCount - 1) return `After #${elements.length}`;
    return `Between #${idx} & #${idx + 1}`;
  }

  function handleOverride(idx: number, val: PostLength) {
    const next = { ...overrides, [idx]: val };
    onOverridesChange(next);
  }

  function handleReset() {
    onOverridesChange({});
  }

  const hasOverrides = Object.keys(overrides).length > 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Post Lengths</CardTitle>
          {hasOverrides && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleReset}>
              Reset
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {Array.from({ length: postCount }, (_, i) => {
            const auto = getAutoLength(i);
            const isOverridden = overrides[i] !== undefined;
            const current: PostLength = isOverridden ? overrides[i] : auto;

            // Filter available lengths for 90mm posts (no 1200mm)
            const availableLengths = POST_LENGTHS.filter(
              (l) => !(postSize === 90 && l === 1200)
            );

            return (
              <div key={i} className="flex items-center gap-2">
                <Label className="text-xs text-slate-500 w-24 shrink-0 leading-tight">
                  {getPostLabel(i)}
                </Label>
                <div className={`flex-1 ${isOverridden ? "ring-2 ring-blue-500 rounded-md" : ""}`}>
                  <Select
                    value={String(current)}
                    onValueChange={(v) => handleOverride(i, Number(v) as PostLength)}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableLengths.map((l) => (
                        <SelectItem key={l} value={String(l)}>
                          {l}mm{l === auto && !isOverridden ? " (auto)" : l === auto ? " (auto)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {isOverridden && (
                  <span className="text-xs text-blue-600 font-medium shrink-0">override</span>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
