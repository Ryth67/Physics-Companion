import type { ComponentType } from "react";
import type { T } from "../ui";
import functions from "./functions";
import spring from "./spring";
import slits from "./slits";
import residue from "./residue";
export type Experiment = {
  id: string;
  View: ComponentType;
  lesson: (t: T) =>
    | { name: string; standalone: true }
    | {
        name: string;
        subject: string;
        question: string;
        intuition: string;
        model: string;
        conditions: string;
        steps: string[];
        check: string;
        answer: string;
        extension: string;
      };
};
export const catalog: Experiment[] = [spring, slits, residue, functions];
export const permalink = (id: string) =>
  "playground.html?experiment=" + encodeURIComponent(id);
