import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('T01: đặt được một lịch hợp lệ', async () => {
  const response = await app.book({date: '2099-03-02', title: 'Kế hoạch tuần'});
  assert.equal(response.status, 201);
  const saved = (await app.listBookings()).find((item) => item.title === 'Kế hoạch tuần');
  assert.ok(saved);
  assert.equal(saved.status, 'booked');
});

test('T03: đặt chồng giờ hoặc trùng đúng giờ cùng phòng bị từ chối', async () => {
  const created = await app.book({date: '2099-03-11', startTime: '09:00', endTime: '10:00'});
  assert.equal(created.status, 201);

  const overlap = await app.book({date: '2099-03-11', startTime: '09:30', endTime: '10:30'});
  assert.equal(overlap.status, 409);

  const duplicate = await app.book({date: '2099-03-11', startTime: '09:00', endTime: '10:00'});
  assert.equal(duplicate.status, 409);

  const sameDay = (await app.listBookings()).filter((item) => item.date === '2099-03-11');
  assert.equal(sameDay.length, 1);
});

test('T05: giờ ngược hoặc bằng nhau bị từ chối', async () => {
  const reversed = await app.book({date: '2099-03-13', startTime: '11:00', endTime: '10:00'});
  assert.equal(reversed.status, 400);

  const equal = await app.book({date: '2099-03-13', startTime: '10:00', endTime: '10:00'});
  assert.equal(equal.status, 400);

  const sameDay = (await app.listBookings()).filter((item) => item.date === '2099-03-13');
  assert.equal(sameDay.length, 0);
});

test('T06: nội dung chỉ có dấu cách bị từ chối', async () => {
  const response = await app.book({date: '2099-03-14', title: '   '});
  assert.equal(response.status, 400);

  const sameDay = (await app.listBookings()).filter((item) => item.date === '2099-03-14');
  assert.equal(sameDay.length, 0);
});

test('T08: hủy được lịch đã tạo và mở lại khung giờ', async () => {
  const created = await app.book({date: '2099-03-15', title: 'Chờ hủy'});
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find((item) => item.date === '2099-03-15' && item.title === 'Chờ hủy');
  assert.ok(target);

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);

  const afterCancel = (await app.listBookings()).find((item) => item.id === target.id);
  assert.ok(afterCancel);
  assert.equal(afterCancel.status, 'cancelled');

  const rebooked = await app.book({date: '2099-03-15', title: 'Đặt lại'});
  assert.equal(rebooked.status, 201);
});

test('T09: hủy các buổi còn lại giữ nguyên buổi trước', async () => {
  const created = await app.book({date: '2099-04-06', repeatWeekly: true, weeks: 3});
  assert.equal(created.status, 201);
  const series = (await app.listBookings()).filter((item) => item.seriesId === created.body.seriesId);
  const cancelResponse = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelResponse.status, 200);
  const statuses = (await app.listBookings())
    .filter((item) => item.seriesId === created.body.seriesId)
    .map((item) => item.status);
  assert.deepEqual(statuses, ['booked', 'cancelled', 'cancelled']);
});

test('T10: số tuần lặp bằng 1 bị từ chối', async () => {
  const response = await app.book({date: '2099-05-04', repeatWeekly: true, weeks: 1});
  assert.equal(response.status, 400);

  const sameDay = (await app.listBookings()).filter((item) => item.date === '2099-05-04');
  assert.equal(sameDay.length, 0);
});
