export class NotificationService {
  notify(channel: string, message: string) {
    return { channel, message };
  }
}
