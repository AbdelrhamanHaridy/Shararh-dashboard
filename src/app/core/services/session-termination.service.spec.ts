import { SessionTerminationService } from './session-termination.service';

describe('SessionTerminationService', () => {
  let service: SessionTerminationService;

  beforeEach(() => {
    service = new SessionTerminationService();
  });

  it('accepts admin-ended session notifications', () => {
    const accepted = service.receiveRealtimeMessage({
      title: 'تنبيه الجلسة',
      body: 'تم إنهاء الجلسة الحالية بواسطة الإدارة.',
      type: 'SESSION_ENDED_BY_ADMIN',
      session_id: 123,
      priority: 'high',
    });

    expect(accepted).toBe(true);
    expect(service.notification()).toEqual({
      title: 'تنبيه الجلسة',
      body: 'تم إنهاء الجلسة الحالية بواسطة الإدارة.',
      type: 'SESSION_ENDED_BY_ADMIN',
      session_id: 123,
      priority: 'high',
    });
  });

  it('accepts session-closed notifications including the excluded device', () => {
    const accepted = service.receiveRealtimeMessage({
      title: 'تنبيه الجلسة',
      body: 'تم إنهاء الجلسة الحالية من جهاز آخر.',
      type: 'SESSION_CLOSED',
      session_id: 123,
      priority: 'high',
      exclude_device_id: 45,
    });

    expect(accepted).toBe(true);
    expect(service.notification()).toMatchObject({
      type: 'SESSION_CLOSED',
      exclude_device_id: 45,
    });
  });

  it('ignores unrelated messages and clears the active notification', () => {
    expect(service.receiveRealtimeMessage({ type: 'OTHER_EVENT' })).toBe(false);
    expect(service.notification()).toBeNull();

    service.receiveRealtimeMessage({
      title: 'تنبيه الجلسة',
      body: 'تم إنهاء الجلسة الحالية بواسطة الإدارة.',
      type: 'SESSION_ENDED_BY_ADMIN',
      session_id: 123,
      priority: 'high',
    });
    service.clearNotification();

    expect(service.notification()).toBeNull();
  });
});
