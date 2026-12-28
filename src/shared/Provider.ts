import type { ExtractedProblem } from "./models/Problem";

export interface Provider {
    readonly name: string;
    extractProblem(): ExtractedProblem;
    initialize(): void;
}
