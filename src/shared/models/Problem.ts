import type { ProblemMetadata } from "./ProblemMetadata";

export interface Example {
    input: string;
    output: string;
    explanation?: string;
}

export interface ExtractedProblem extends ProblemMetadata {
    timeLimit?: string;
    memoryLimit?: string;
    statement: string;
    input?: string;
    output?: string;
    examples: Example[];
    constraints?: string;
    note?: string;
}
