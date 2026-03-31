"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import {
  FenceElement,
  PostLength,
  PostMounting,
  PostSize,
  WallFixedEnds,
  calcTotalRunLength,
} from "@/lib/fence-types";
import { computeMaterials } from "@/lib/materials";

interface ExportPdfButtonProps {
  elements: FenceElement[];
  postSize: PostSize;
  postMounting: PostMounting;
  postLengthOverrides: Record<number, PostLength>;
  wallFixedEnds: WallFixedEnds;
  hidePrices: boolean;
}

export function ExportPdfButton({
  elements,
  postSize,
  postMounting,
  postLengthOverrides,
  wallFixedEnds,
  hidePrices,
}: ExportPdfButtonProps) {
  async function handleExport() {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF({ orientation: "landscape", format: "a4" });
    const today = new Date().toISOString().slice(0, 10);
    const totalRunMm = calcTotalRunLength(elements, postSize);

    // Header
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Fence Run — Materials & Elevation", 14, 18);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Date: ${today}`, 14, 26);
    doc.text(`Total Run Length: ${totalRunMm.toLocaleString()}mm`, 14, 32);
    doc.text(`Post Mounting: ${postMounting === "sunken" ? "Sunken" : "Bolt-down"}`, 14, 38);

    // SVG elevation → canvas → PNG
    const svgEl = document.querySelector<SVGSVGElement>(".fence-elevation-svg");
    if (svgEl) {
      try {
        const svgData = new XMLSerializer().serializeToString(svgEl);
        const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(svgBlob);
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = reject;
          img.src = url;
        });
        const canvas = document.createElement("canvas");
        const scale = 2;
        canvas.width = svgEl.width.baseVal.value * scale;
        canvas.height = svgEl.height.baseVal.value * scale;
        const ctx = canvas.getContext("2d")!;
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);

        const pngData = canvas.toDataURL("image/png");
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const imgAspect = canvas.width / canvas.height;
        const maxW = pageW - 28;
        const maxH = 90;
        const w = Math.min(maxW, maxH * imgAspect);
        const h = w / imgAspect;
        doc.addImage(pngData, "PNG", 14, 46, w, h);

        // Materials table below image
        const tableStartY = 46 + h + 8;
        const items = computeMaterials(elements, postSize, postMounting, postLengthOverrides, wallFixedEnds);
        const total = items.reduce((s, i) => s + i.subtotal, 0);

        const head = hidePrices
          ? [["Item", "Qty"]]
          : [["Item", "Qty", "Unit Price", "Subtotal"]];

        const body = items.map((item) =>
          hidePrices
            ? [item.name, String(item.qty)]
            : [item.name, String(item.qty), `£${item.unitPrice.toFixed(2)}`, `£${item.subtotal.toFixed(2)}`]
        );

        if (!hidePrices) {
          body.push(["Estimated Total", "", "", `£${total.toFixed(2)}`]);
        }

        autoTable(doc, {
          head,
          body,
          startY: tableStartY,
          styles: { fontSize: 8 },
          headStyles: { fillColor: [51, 51, 51] },
          margin: { left: 14, right: 14 },
        });
      } catch (err) {
        console.error("Failed to embed elevation image:", err);
        // Continue without image
        const items = computeMaterials(elements, postSize, postMounting, postLengthOverrides, wallFixedEnds);
        const total = items.reduce((s, i) => s + i.subtotal, 0);
        const head = hidePrices ? [["Item", "Qty"]] : [["Item", "Qty", "Unit Price", "Subtotal"]];
        const body = items.map((item) =>
          hidePrices
            ? [item.name, String(item.qty)]
            : [item.name, String(item.qty), `£${item.unitPrice.toFixed(2)}`, `£${item.subtotal.toFixed(2)}`]
        );
        if (!hidePrices) body.push(["Estimated Total", "", "", `£${total.toFixed(2)}`]);
        autoTable(doc, {
          head,
          body,
          startY: 46,
          styles: { fontSize: 8 },
          headStyles: { fillColor: [51, 51, 51] },
          margin: { left: 14, right: 14 },
        });
      }
    } else {
      // No SVG — just table
      const items = computeMaterials(elements, postSize, postMounting, postLengthOverrides, wallFixedEnds);
      const total = items.reduce((s, i) => s + i.subtotal, 0);
      const head = hidePrices ? [["Item", "Qty"]] : [["Item", "Qty", "Unit Price", "Subtotal"]];
      const body = items.map((item) =>
        hidePrices
          ? [item.name, String(item.qty)]
          : [item.name, String(item.qty), `£${item.unitPrice.toFixed(2)}`, `£${item.subtotal.toFixed(2)}`]
      );
      if (!hidePrices) body.push(["Estimated Total", "", "", `£${total.toFixed(2)}`]);
      autoTable(doc, {
        head,
        body,
        startY: 46,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [51, 51, 51] },
        margin: { left: 14, right: 14 },
      });
    }

    // Footer
    const pageCount = (doc as unknown as { internal: { pages: unknown[] } }).internal.pages.length - 1;
    for (let p = 1; p <= pageCount; p++) {
      doc.setPage(p);
      doc.setFontSize(7);
      doc.setTextColor(150);
      doc.text(
        "Generated by Fence Run Designer — Elite Slatted PSE Range (eDecks). Prices are estimates and may vary.",
        14,
        doc.internal.pageSize.getHeight() - 6
      );
    }

    doc.save(`fence-run-${today}.pdf`);
  }

  return (
    <Button size="sm" onClick={handleExport} className="gap-1.5">
      <Download className="h-4 w-4" />
      Export PDF
    </Button>
  );
}
