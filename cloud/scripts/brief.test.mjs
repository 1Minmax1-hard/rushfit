import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dailyBrief} from './brief.mjs'
const date='2030-01-09'
const snapshot={version:2,rows:[{kind:'plans',key:'2030-01-07/2',body:{type:'train',exercises:[]}},
 {kind:'profile',key:'current',body:{note:'private'}},{kind:'water',key:date,body:3},
 {kind:'activityDays',key:'2030-01-08',body:{status:'no_activity'}}]}
test('Knight gets only a plan and evidence status for the requested day',()=>{
 const b=dailyBrief(snapshot,date,'knight')
 assert.deepEqual(b,{date,version:2,activity:{status:'unconfirmed'},plan:{planned:'train',exercises:0}})
})
test('coach sees measured values, not notes or adjacent days',()=>{
 const b=dailyBrief(snapshot,date,'coach')
 assert.equal(b.nutrition.waterMl,750)
 assert.equal(b.recovery,null)
 assert.ok(!JSON.stringify(b).includes('private'))
})
test('explicit rest with recorded activity requires review',()=>{
 const rows=[...snapshot.rows,{kind:'activityDays',key:date,body:{status:'intentional_rest'}},{kind:'cardio',key:date,body:[{min:15}]}]
 assert.equal(dailyBrief({version:3,rows},date,'knight').activity.needsReview,true)
})
test('invalid inputs never imply a rest day',()=>{
 assert.throws(()=>dailyBrief(snapshot,'2030-02-29','coach'))
 assert.throws(()=>dailyBrief(snapshot,date,'unknown'))
 assert.throws(()=>dailyBrief({version:1,rows:[]},date,'knight'))
})
