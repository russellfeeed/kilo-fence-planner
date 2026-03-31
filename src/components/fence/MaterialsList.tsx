"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FenceElement,
  PostLength,
  PostMounting,
  PostSize,
  WallFixedEnds,
} from "@/lib/fence-types";
import { computeMaterials } from "@/lib/materials";

interface MaterialsListProps {
  elements: FenceElement[];
  postSize: PostSize;
  postMounting: PostMounting;
  postLengthOverrides: Record<number, PostLength>;
  wallFixedEnds: WallFixedEnds;
  hidePrices: boolean;
}

export function MaterialsList({
  elements,
  postSize,
  postMounting,
  postLengthOverrides,
  wallFixedEnds,
  hidePrices,
}: MaterialsListProps) {
  const items = computeMaterials(elements, postSize, postMounting, postLengthOverrides, wallFixedEnds);
  const total = items.reduce((s, item) => s + item.subtotal, 0);

  if (elements.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Materials List</CardTitle>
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
        <CardTitle className="text-base">Materials List</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead className="w-12 text-center">Qty</TableHead>
              {!hidePrices && (
                <>
                  <TableHead className="w-24 text-right">Unit Price</TableHead>
                  <TableHead className="w-24 text-right">Subtotal</TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item, idx) => (
              <TableRow key={idx}>
                <TableCell className="text-sm">{item.name}</TableCell>
                <TableCell className="text-center text-sm">{item.qty}</TableCell>
                {!hidePrices && (
                  <>
                    <TableCell className="text-right text-sm">£{item.unitPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-right text-sm font-medium">£{item.subtotal.toFixed(2)}</TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
          {!hidePrices && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="font-semibold">Estimated Total</TableCell>
                <TableCell className="text-right font-bold text-base">£{total.toFixed(2)}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </CardContent>
    </Card>
  );
}
