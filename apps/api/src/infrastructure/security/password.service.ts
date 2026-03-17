export class PasswordService {
  async hash(password: string) {
    return `hashed:${password}`;
  }
}
