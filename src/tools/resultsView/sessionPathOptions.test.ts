import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiClient } from '../shared/cbioportalClient.js';
import { geneResolver } from '../shared/geneResolver.js';
import { studyResolver } from '../shared/studyResolver.js';
import { MainSessionClient } from './mainSessionClient.js';
import { handleNavigateToResultsView } from '../navigateToResultsView.js';

const femaleOnly = {
    clinicalDataFilters: [
        { attributeId: 'SEX', values: [{ value: 'Female' }] },
    ],
};

/**
 * Stub every call the studyViewFilter (session) path makes. The API client
 * uses superagent, so these method stubs keep it offline; the fetch guard
 * covers the session client and anything else that uses fetch.
 */
function stubPortal(t: any) {
    t.mock.method(globalThis, 'fetch', async (url: unknown) => {
        throw new Error(`unexpected network call in test: ${String(url)}`);
    });
    t.mock.method(geneResolver, 'validateBatch', async (genes: string[]) =>
        genes.map((g) => g.toUpperCase())
    );
    t.mock.method(geneResolver, 'resolvePlotsGene', async (selection: any) =>
        selection ? { ...selection, selectedGeneOption: '7157' } : undefined
    );
    t.mock.method(studyResolver, 'getById', async (studyId: string) => ({
        studyId,
        name: studyId,
        allSampleCount: 3,
    }));
    t.mock.method(apiClient, 'fetchFilteredSamples', async () => [
        { studyId: 'brca', sampleId: 'S1', patientId: 'P1' },
        { studyId: 'brca', sampleId: 'S2', patientId: 'P2' },
    ]);
    const sessions: Record<string, any>[] = [];
    t.mock.method(
        MainSessionClient.prototype,
        'createSession',
        async (body: Record<string, any>) => {
            sessions.push(body);
            return { id: 'session-1' };
        }
    );
    return sessions;
}

async function run(input: Record<string, any>) {
    const response = await handleNavigateToResultsView(input as any);
    return JSON.parse(response.content[0].text);
}

test('studyViewFilter path keeps profileFilter, plots and comparison selections', async (t) => {
    const sessions = stubPortal(t);

    const result = await run({
        studyIds: ['brca'],
        genes: ['TP53: MUT'],
        tab: 'comparison/alterations',
        studyViewFilter: femaleOnly,
        profileFilter: 'mutations',
        comparisonSelectedGroups: ['TP53'],
        plotsHorzSelection: {
            selectedGeneOption: 'TP53',
            dataType: 'MRNA_EXPRESSION',
        },
    });

    assert.equal(result.success, true, JSON.stringify(result));
    // profileFilter is a session prop on the results page, so it goes into the session
    assert.equal(sessions.length, 1);
    assert.equal(sessions[0].profileFilter, 'mutations');
    assert.equal(sessions[0].case_ids, 'brca:S1+brca:S2');

    // plots and comparison selections are URL props, honored next to session_id
    const params = new URL(result.url).searchParams;
    assert.equal(params.get('session_id'), 'session-1');
    assert.deepEqual(JSON.parse(params.get('comparison_selectedGroups')!), [
        'TP53',
        'TP53: MUT',
    ]);
    assert.deepEqual(JSON.parse(params.get('plots_horz_selection')!), {
        selectedGeneOption: '7157',
        dataType: 'MRNA_EXPRESSION',
    });
    assert.equal(params.get('plots_vert_selection'), null);
});

test('studyViewFilter path adds nothing when those options are not given', async (t) => {
    const sessions = stubPortal(t);

    const result = await run({
        studyIds: ['brca'],
        genes: ['TP53'],
        tab: 'oncoprint',
        studyViewFilter: femaleOnly,
    });

    assert.equal(result.success, true, JSON.stringify(result));
    assert.ok(!('profileFilter' in sessions[0]));
    const params = new URL(result.url).searchParams;
    for (const key of [
        'comparison_selectedGroups',
        'plots_horz_selection',
        'plots_vert_selection',
    ]) {
        assert.equal(params.get(key), null, key);
    }
});
