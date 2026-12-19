/**
 * Detection of filter-based comparison groups that resolve to the same
 * samples. Comparing a group with itself shows no difference, so the tool
 * should fail with guidance instead of returning a comparison URL (#73).
 */

export interface ResolvedGroup {
    name: string;
    samples: { studyId: string; sampleId: string }[];
}

/**
 * Returns the first pair of groups whose sample sets are identical, or null
 * when every group is distinct.
 */
export function findIdenticalGroups<G extends ResolvedGroup>(
    groups: G[]
): [G, G] | null {
    const seen = new Map<string, G>();
    for (const group of groups) {
        const key = [
            ...new Set(group.samples.map((s) => `${s.studyId}_${s.sampleId}`)),
        ]
            .sort()
            .join('\n');
        const earlier = seen.get(key);
        if (earlier) return [earlier, group];
        seen.set(key, group);
    }
    return null;
}

export function identicalGroupsMessage(
    first: ResolvedGroup,
    second: ResolvedGroup
): string {
    return (
        `Groups "${first.name}" and "${second.name}" contain the same ` +
        `${first.samples.length} samples, so the comparison would show no ` +
        'difference. Study-view filters cannot select a specific protein ' +
        'change or position. For variant-level groups, use ' +
        'navigate_to_results_view with OQL (e.g. `EGFR: MUT = T790M`) and a ' +
        'comparison tab (e.g. "comparison/alterations"). Its Unaltered group ' +
        'is every other sample; to compare against the other EGFR-mutated ' +
        'samples only, also pass a studyViewFilter with the EGFR geneFilter.'
    );
}
