import test from 'node:test'
import assert from 'node:assert/strict'
import {bookingTimezone,validBookingSlot,bookingTransition,bookingRequestHash,publicBooking} from '../src/services/websiteBooking.js'
test('booking validates local dates and half-hour times within 90 days',()=>{
 const now=new Date('2026-12-29T13:00:00Z'),zone='Asia/Kolkata'
 assert.equal(validBookingSlot('2026-12-29','18:30',zone,now),false)
 assert.equal(validBookingSlot('2026-12-29','19:00',zone,now),true)
 assert.equal(validBookingSlot('2026-12-29','19:15',zone,now),false)
 assert.equal(validBookingSlot('2027-02-30','09:00',zone,now),false)
 assert.equal(validBookingSlot('2027-12-29','09:00',zone,now),false)
 assert.equal(bookingTimezone('invalid/timezone'),'Asia/Kolkata')
})
test('booking state transitions cannot confirm cancelled or completed requests',()=>{
 assert.equal(bookingTransition('requested','confirmed'),true)
 assert.equal(bookingTransition('confirmed','completed'),true)
 assert.equal(bookingTransition('cancelled','confirmed'),false)
 assert.equal(bookingTransition('completed','confirmed'),false)
 const a={name:'Test',phone:'+919876543210',service:'Visit',date:'2027-01-02',time:'09:00'}
 assert.notEqual(bookingRequestHash(a),bookingRequestHash({...a,time:'09:30'}))
 assert.equal(publicBooking({customerPhone:a.phone,reference:'r'}).customerPhone,undefined)
})
