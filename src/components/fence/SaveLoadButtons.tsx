"use client";

import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Save, FolderOpen } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import {
  FenceElement,
  PostLength,
  PostMounting,
  PostSize,
  WallFixedEnds,
} from "@/lib/fence-types";

const SAVE_VERSION = 3;

interface SaveState {
  version: number;
  elements: FenceElement[];
  postMounting: PostMounting;
  postSize: PostSize;
  wallFixedEnds: WallFixedEnds;
  postLengthOverrides: Record<number, PostLength>;
  totalLength: string;
}

interface SaveLoadButtonsProps {
  elements: FenceElement[];
  postMounting: PostMounting;
  postSize: PostSize;
  wallFixedEnds: WallFixedEnds;
  postLengthOverrides: Record<number, PostLength>;
  totalLength: string;
  onLoad: (state: Omit<SaveState, "version">) => void;
}

export function SaveLoadButtons({
  elements,
  postMounting,
  postSize,
  wallFixedEnds,
  postLengthOverrides,
  totalLength,
  onLoad,
}: SaveLoadButtonsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleSave() {
    const state: SaveState = {
      version: SAVE_VERSION,
      elements,
      postMounting,
      postSize,
      wallFixedEnds,
      postLengthOverrides,
      totalLength,
    };
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fence-design.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleLoadClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string) as SaveState;
        if (!data.version || !data.elements || !Array.isArray(data.elements)) {
          throw new Error("Invalid format");
        }
        onLoad({
          elements: data.elements,
          postMounting: data.postMounting ?? "sunken",
          postSize: data.postSize ?? 100,
          wallFixedEnds: data.wallFixedEnds ?? { start: false, end: false },
          postLengthOverrides: data.postLengthOverrides ?? {},
          totalLength: data.totalLength ?? "",
        });
        toast({ title: "Design loaded", description: `Loaded ${data.elements.length} element(s).` });
      } catch {
        toast({
          title: "Load failed",
          description: "Could not read the design file. Please check the format.",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be reloaded
    e.target.value = "";
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={handleSave} className="gap-1.5">
        <Save className="h-4 w-4" />
        Save
      </Button>
      <Button size="sm" variant="outline" onClick={handleLoadClick} className="gap-1.5">
        <FolderOpen className="h-4 w-4" />
        Load
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
