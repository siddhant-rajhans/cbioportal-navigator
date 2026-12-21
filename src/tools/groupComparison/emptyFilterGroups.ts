/**
 * Detection of filter-based comparison groups whose studyViewFilter is empty.
 * An empty filter selects every sample in the cohort, so such a group is never
 * what the caller meant; fail before any samples are fetched (#74 review).
 */

function isEmptyValue(value: unknown): boolean {
    if (value === undefined || value === null) return true;
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === 'object') return Object.keys(value).length === 0;
    return false;
}

/**
 * True when every field of the filter is missing or empty. A filter with only
 * `studyIds` is not empty: it selects whole studies (a per-study split).
 */
export function isEmptyStudyViewFilter(
    filter: Record<string, unknown> | undefined
): boolean {
    return Object.values(filter ?? {}).every(isEmptyValue);
}

export function emptyFilterMessage(groupName: string): string {
    return (
        `Group "${groupName}" has an empty studyViewFilter, which selects ` +
        'every sample in the cohort. For "everyone else", give that group ' +
        'isUnselected: true and no studyViewFilter; for a high/low split of ' +
        'a continuous value such as expression, use the bins from ' +
        'get_studyviewfilter_options.'
    );
}
