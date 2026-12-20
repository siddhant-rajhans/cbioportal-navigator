import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { apiClient } from '../shared/cbioportalClient.js';
import { initPrompts } from '../shared/promptLoader.js';
import { ComparisonSessionClient } from './comparisonSessionClient.js';
import { createGroup, type SessionGroupData } from './groupBuilder.js';
import {
    createNavigateToGroupComparisonTool,
    navigateToGroupComparison,
} from '../navigateToGroupComparison.js';

const sexFilter = (value: string) => ({
    clinicalDataFilters: [{ attributeId: 'SEX', values: [{ value }] }],
});

test('createGroup sets color only when one is given (issue #72)', () => {
    const samples = [{ studyId: 'brca', sampleId: 'S1' }];
    assert.equal(
        createGroup('Female', samples, ['brca'], '#dc3912').color,
        '#dc3912'
    );
    assert.ok(!('color' in createGroup('Female', samples, ['brca'])));
});

test('group colors reach the comparison session (issue #72)', async (t) => {
    const sample = (sampleId: string) => ({
        studyId: 'brca',
        sampleId,
        patientId: `P-${sampleId}`,
    });
    t.mock.method(apiClient, 'fetchFilteredSamples', async (filter: any) => {
        const value = filter.clinicalDataFilters?.[0]?.values?.[0]?.value;
        if (value === 'Female') return [sample('S1')];
        if (value === 'Male') return [sample('S2')];
        return [sample('S1'), sample('S2'), sample('S3')];
    });
    let sent: { groups: SessionGroupData[] } | undefined;
    t.mock.method(
        ComparisonSessionClient.prototype,
        'createSession',
        async (session: { groups: SessionGroupData[] }) => {
            sent = session;
            return { id: 'session-1' };
        }
    );

    await navigateToGroupComparison({
        studyIds: ['brca'],
        groups: [
            {
                name: 'Female',
                studyViewFilter: sexFilter('Female'),
                color: '#dc3912',
            },
            { name: 'Male', studyViewFilter: sexFilter('Male') },
            { name: 'Other', isUnselected: true, color: '#109618' },
        ],
    });

    assert.deepEqual(
        sent?.groups.map((g) => [g.name, g.color]),
        [
            ['Female', '#dc3912'],
            ['Male', undefined],
            ['Other', '#109618'],
        ]
    );
    assert.ok(!('color' in sent!.groups[1]));
});

test('color must be a 6-digit hex code, on either group type (issue #72)', () => {
    initPrompts();
    const schema = z.object(createNavigateToGroupComparisonTool().inputSchema);
    const input = (color: string, otherColor?: string) => ({
        studyIds: ['brca'],
        groups: [
            { name: 'Female', studyViewFilter: sexFilter('Female'), color },
            {
                name: 'Other',
                isUnselected: true,
                ...(otherColor && { color: otherColor }),
            },
        ],
    });

    const valid = schema.safeParse(input('#DC3912', '#109618'));
    assert.ok(valid.success);
    assert.equal(valid.data.groups[0].color, '#DC3912');
    assert.equal(valid.data.groups[1].color, '#109618');
    for (const bad of ['red', '#dc391', 'dc3912', '#dc3912ff']) {
        assert.ok(!schema.safeParse(input(bad)).success, bad);
        assert.ok(!schema.safeParse(input('#dc3912', bad)).success, bad);
    }
});
