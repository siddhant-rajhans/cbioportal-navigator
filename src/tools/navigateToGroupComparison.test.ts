import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiClient } from './shared/cbioportalClient.js';
import { ComparisonSessionClient } from './groupComparison/comparisonSessionClient.js';
import { navigateToGroupComparison } from './navigateToGroupComparison.js';

const egfrMutated = {
    geneFilters: [
        {
            molecularProfileIds: ['luad_mskimpact_2021_mutations'],
            geneQueries: [[{ hugoGeneSymbol: 'EGFR' }]],
        },
    ],
};

test('rejects two groups that resolve to the same samples (issue #73)', async (t) => {
    const samples = [
        { studyId: 'luad_mskimpact_2021', sampleId: 'P-1' },
        { studyId: 'luad_mskimpact_2021', sampleId: 'P-2' },
    ];
    const fetchSamples = t.mock.method(
        apiClient,
        'fetchFilteredSamples',
        async () => samples
    );
    // Stub the session call so a missing check fails here, offline.
    const createSession = t.mock.method(
        ComparisonSessionClient.prototype,
        'createSession',
        async () => ({ id: 'should-not-be-created' })
    );

    await assert.rejects(
        navigateToGroupComparison({
            studyIds: ['luad_mskimpact_2021'],
            groups: [
                { name: 'EGFR T790M', studyViewFilter: egfrMutated },
                { name: 'EGFR sensitizing', studyViewFilter: egfrMutated },
            ],
        }),
        /"EGFR T790M" and "EGFR sensitizing" contain the same 2 samples/
    );
    assert.equal(fetchSamples.mock.callCount(), 2);
    assert.equal(createSession.mock.callCount(), 0);
});

test('rejects a group with an empty filter before fetching samples', async (t) => {
    const fetchSamples = t.mock.method(
        apiClient,
        'fetchFilteredSamples',
        async () => []
    );

    // The 2026-12-20 case on #74: RHOA-high and RHOA-low, both `{}`
    await assert.rejects(
        navigateToGroupComparison({
            studyIds: ['brca_tcga_pan_can_atlas_2018'],
            groups: [
                { name: 'RHOA-high', studyViewFilter: {} },
                { name: 'RHOA-low', studyViewFilter: {} },
            ],
        }),
        /Group "RHOA-high" has an empty studyViewFilter/
    );
    assert.equal(fetchSamples.mock.callCount(), 0);
});
