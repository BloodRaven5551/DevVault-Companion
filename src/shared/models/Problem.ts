import type { ProblemMetadata } from "./ProblemMetadata";

export interface Example {
    input: string;
    output: string;
    explanation?: string;
}

export interface Problem extends ProblemMetadata {
    statement: string;
}