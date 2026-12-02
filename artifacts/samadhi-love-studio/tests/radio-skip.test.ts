import test from 'node:test';import assert from 'node:assert/strict';import {nextTrackAfterFailure} from '../app/radio-skip';
test('a broken track moves on to the next one, wrapping around',()=>{assert.equal(nextTrackAfterFailure(['a','b','c'],'b',new Set(['b'])),'c');assert.equal(nextTrackAfterFailure(['a','b','c'],'c',new Set(['c'])),'a');});
test('tracks that already failed are skipped',()=>{assert.equal(nextTrackAfterFailure(['a','b','c'],'a',new Set(['a','b'])),'c');});
test('when every track fails it stops instead of looping forever',()=>{assert.equal(nextTrackAfterFailure(['a','b'],'b',new Set(['a','b'])),null);assert.equal(nextTrackAfterFailure(['a'],'a',new Set(['a'])),null);assert.equal(nextTrackAfterFailure([],'a',new Set()),null);});
