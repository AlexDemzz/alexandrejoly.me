import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType } from "react";

import { DitherIcon } from "@/components/dither-icon";
import { FormulaIcon } from "@/components/formula-icon";
import { Formula1Icon } from "@/components/formula1-icon";
import { LabIcon } from "@/components/lab-icon";
import { LiteralIcon } from "@/components/literal-icon";
import {
  ASCII_PAGE,
  DITHER_PAGE,
  FORMULA1_PAGE,
  FORMULA_PAGE,
  LITERAL_PAGE,
} from "@/content";

export interface LabPage {
  description: string;
  Icon: ComponentType;
  title: string;
  to: LinkProps["to"];
}

/** The Lab's experiments, newest first: its rows and its sidebar list them in this order. */
export const LAB_PAGES: readonly LabPage[] = [
  {
    description: DITHER_PAGE.rowDescription,
    Icon: DitherIcon,
    title: DITHER_PAGE.title,
    to: "/lab/dither-wave",
  },
  {
    description: LITERAL_PAGE.rowDescription,
    Icon: LiteralIcon,
    title: LITERAL_PAGE.title,
    to: "/lab/literal-ui",
  },
  {
    description: FORMULA1_PAGE.rowDescription,
    Icon: Formula1Icon,
    title: FORMULA1_PAGE.title,
    to: "/lab/formula-1",
  },
  {
    description: FORMULA_PAGE.rowDescription,
    Icon: FormulaIcon,
    title: FORMULA_PAGE.title,
    to: "/lab/formula-2030",
  },
  {
    description: ASCII_PAGE.rowDescription,
    Icon: LabIcon,
    title: ASCII_PAGE.title,
    to: "/lab/ascii",
  },
];
