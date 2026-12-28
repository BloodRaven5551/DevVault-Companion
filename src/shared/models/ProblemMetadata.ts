export interface ProblemMetadata {
    provider: string;
    providerProblemId: string;
    contestId?: number;
    problemIndex?: string;
    title: string;
    url: string;
    tags?: string[];
    rating?: number;
}
