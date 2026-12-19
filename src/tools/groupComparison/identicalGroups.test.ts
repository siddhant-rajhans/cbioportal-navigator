import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    findIdenticalGroups,
    identicalGroupsMessage,
} from './identicalGroups.js';

const sample = (sampleId: string, studyId = 'luad_mskimpact_2021') => ({
    studyId,
    sampleId,
});

test('finds two groups with the same samples (issue #73)', () => {
    const groups = [
        { name: 'EGFR T790M', samples: [sample('P-1'), sample('P-2')] },
        { name: 'EGFR sensitizing', samples: [sample('P-2'), sample('P-1')] },
    ];
    const pair = findIdenticalGroups(groups);
    assert.ok(pair);
    assert.deepEqual(
        pair.map((g) => g.name),
        ['EGFR T790M', 'EGFR sensitizing']
    );
});

test('returns null when the sample sets differ', () => {
    const groups = [
        { name: 'A', samples: [sample('P-1'), sample('P-2')] },
        { name: 'B', samples: [sample('P-1')] },
        { name: 'C', samples: [sample('P-3')] },
    ];
    assert.equal(findIdenticalGroups(groups), null);
});

test('treats the same sample ID in different studies as different samples', () => {
    const groups = [
        { name: 'LUAD', samples: [sample('S-1', 'luad_tcga')] },
        { name: 'LUSC', samples: [sample('S-1', 'lusc_tcga')] },
    ];
    assert.equal(findIdenticalGroups(groups), null);
});

test('finds a duplicate among more than two groups', () => {
    const groups = [
        { name: 'A', samples: [sample('P-1')] },
        { name: 'B', samples: [sample('P-2')] },
        { name: 'C', samples: [sample('P-1')] },
    ];
    const pair = findIdenticalGroups(groups);
    assert.ok(pair);
    assert.deepEqual(
        pair.map((g) => g.name),
        ['A', 'C']
    );
});

test('the error names both groups and points to OQL in the results view', () => {
    const message = identicalGroupsMessage(
        { name: 'EGFR T790M', samples: [sample('P-1'), sample('P-2')] },
        { name: 'EGFR sensitizing', samples: [sample('P-1'), sample('P-2')] }
    );
    assert.match(message, /"EGFR T790M" and "EGFR sensitizing"/);
    assert.match(message, /same 2 samples/);
    assert.match(message, /navigate_to_results_view/);
    assert.match(message, /EGFR: MUT = T790M/);
    assert.match(message, /comparison\/alterations/);
    assert.match(message, /studyViewFilter with the EGFR geneFilter/);
});
