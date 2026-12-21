import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    emptyFilterMessage,
    isEmptyStudyViewFilter,
} from './emptyFilterGroups.js';

test('an empty or all-empty filter selects every sample', () => {
    assert.equal(isEmptyStudyViewFilter({}), true);
    assert.equal(isEmptyStudyViewFilter(undefined), true);
    assert.equal(
        isEmptyStudyViewFilter({ clinicalDataFilters: [], geneFilters: [] }),
        true
    );
});

test('a filter with any criterion, or only studyIds, is not empty', () => {
    assert.equal(isEmptyStudyViewFilter({ studyIds: ['brca_tcga'] }), false);
    assert.equal(
        isEmptyStudyViewFilter({
            geneFilters: [
                {
                    molecularProfileIds: ['brca_tcga_mutations'],
                    geneQueries: [[{ hugoGeneSymbol: 'TP53' }]],
                },
            ],
        }),
        false
    );
});

test('the message names the group and points to isUnselected and bins', () => {
    const message = emptyFilterMessage('RHOA-high');
    assert.match(message, /Group "RHOA-high" has an empty studyViewFilter/);
    assert.match(message, /isUnselected: true and no studyViewFilter/);
    assert.match(message, /bins from get_studyviewfilter_options/);
});
