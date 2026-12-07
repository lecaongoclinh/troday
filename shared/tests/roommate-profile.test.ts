import test from 'node:test';
import assert from 'node:assert/strict';
import { roommateDraft, roommateProfileBody } from '../api/roommate-profile.ts';

test('profile uses own habits and ignores legacy partner requirements', () => {
    const draft = roommateDraft({ preferredLocation: 'Ha Noi', availableFrom: '2026-12-08' }, [
        { criterionId: '1', selfValue: 'false', preferredValue: 'true', isMandatory: true, importance: 5 },
        { criterionId: '2', selfValue: null, preferredValue: 'true', isMandatory: true },
    ]);
    const criteria = ['1', '2'].map(id => ({ id, code: 'SMOKING', name: 'Smoking', valueType: 'BOOLEAN' }));
    assert.deepEqual(roommateProfileBody(draft, criteria).criteria, [
        { criterionId: '1', selfValue: false, preferredValue: false, isMandatory: false, importance: 3 },
    ]);
});
