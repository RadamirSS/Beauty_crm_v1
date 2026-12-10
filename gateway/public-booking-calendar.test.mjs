import test from 'node:test';
import assert from 'node:assert/strict';
import {publicDayState} from './public-booking-calendar.mjs';
import {intervalFor,overlap,workingIntervalAllowed} from './booking-constraints.mjs';
test('public calendar distinguishes available, full and closed working days',()=>{
 assert.deepEqual(publicDayState({start:'09:00',end:'18:00'},['09:00','10:00']),{available:true,count:2,working:true,status:'available'});
 assert.deepEqual(publicDayState({start:'09:00',end:'18:00'},[]),{available:false,count:0,working:true,status:'unavailable'});
 assert.deepEqual(publicDayState(null,[]),{available:false,count:0,working:false,status:'closed'});
 assert.deepEqual(publicDayState({start:'09:00',end:'18:00'},[],false),{available:false,count:null,working:true,status:'unverified'});
});
test('service duration and preparation/cleanup buffers must fit inside the working day',()=>{
 const day='2026-12-10',plan={start:'09:00',end:'18:00',breaks:[{start:'13:00',end:'14:00'}]};
 const ninety=intervalFor(day+' 10:00',90,10,15);
 assert.equal(workingIntervalAllowed(ninety,day,plan),true);
 assert.equal(workingIntervalAllowed(intervalFor(day+' 12:00',90,0,15),day,plan),false);
 assert.equal(workingIntervalAllowed(intervalFor(day+' 16:30',90,0,15),day,plan),false);
});
test('a candidate slot cannot overlap an existing appointment after buffers',()=>{
 const day='2026-12-10',candidate=intervalFor(day+' 10:00',60,10,15),booked={start:Date.parse(day+'T11:10:00'),end:Date.parse(day+'T12:00:00')};
 assert.equal(overlap(candidate,booked),true);
 assert.equal(overlap(intervalFor(day+' 12:15',45,0,0),booked),false);
});
