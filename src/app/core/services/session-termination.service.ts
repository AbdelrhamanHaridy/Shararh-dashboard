import { Injectable, signal } from '@angular/core';

interface SessionTerminationBase {
  title: string;
  body: string;
  session_id: number;
  priority: 'high';
}

export type SessionTerminationNotification =
  | (SessionTerminationBase & { type: 'SESSION_ENDED_BY_ADMIN' })
  | (SessionTerminationBase & {
      type: 'SESSION_CLOSED';
      exclude_device_id: number;
    });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function hasValidBaseFields(
  value: Record<string, unknown>,
): value is Record<string, unknown> & SessionTerminationBase {
  return (
    typeof value['title'] === 'string' &&
    value['title'].trim().length > 0 &&
    typeof value['body'] === 'string' &&
    value['body'].trim().length > 0 &&
    typeof value['session_id'] === 'number' &&
    Number.isSafeInteger(value['session_id']) &&
    value['session_id'] > 0 &&
    value['priority'] === 'high'
  );
}

@Injectable({ providedIn: 'root' })
export class SessionTerminationService {
  private readonly notificationState = signal<SessionTerminationNotification | null>(null);
  readonly notification = this.notificationState.asReadonly();

  receiveRealtimeMessage(payload: unknown): boolean {
    if (!isRecord(payload)) return false;

    const type = payload['type'];
    if (type !== 'SESSION_ENDED_BY_ADMIN' && type !== 'SESSION_CLOSED') {
      return false;
    }

    if (!hasValidBaseFields(payload)) {
      console.error('Received an invalid session termination notification:', payload);
      return false;
    }

    const title = payload['title'];
    const body = payload['body'];
    const sessionId = payload['session_id'];

    if (type === 'SESSION_ENDED_BY_ADMIN') {
      this.notificationState.set({
        title,
        body,
        type,
        session_id: sessionId,
        priority: 'high',
      });
      return true;
    }

    const excludeDeviceId = payload['exclude_device_id'];
    if (
      typeof excludeDeviceId !== 'number' ||
      !Number.isSafeInteger(excludeDeviceId) ||
      excludeDeviceId <= 0
    ) {
      console.error('Received an invalid SESSION_CLOSED notification:', payload);
      return false;
    }

    this.notificationState.set({
      title,
      body,
      type,
      session_id: sessionId,
      priority: 'high',
      exclude_device_id: excludeDeviceId,
    });
    return true;
  }

  clearNotification(): void {
    this.notificationState.set(null);
  }
}
