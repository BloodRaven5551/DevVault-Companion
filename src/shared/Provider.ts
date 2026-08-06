import type { ProblemMetadata } from "./models/ProblemMetadata";

export interface Provider {
    initialize(): void;

    extractMetadata(): ProblemMetadata;
}