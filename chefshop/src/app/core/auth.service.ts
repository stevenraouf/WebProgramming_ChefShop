import { Injectable, computed, inject } from '@angular/core';
import { DatabaseService } from './database.service';
import { DEFAULT_PREFERENCES, Role, User } from './models';

export interface SignupData {
  username: string;
  name: string;
  email: string;
  password: string;
  picture: string;
  cardNumber: string;
  expiry: string;
  cuisine: string;
  vegetarian: boolean;
  newsletter: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private db = inject(DatabaseService);
  readonly user = this.db.user.asReadonly();
  readonly isFinance = computed(() => ['admin', 'accounting'].includes(this.user()?.role || ''));

  async login(username: string, password: string): Promise<void> {
    await this.db.mutate('POST', 'login', { username: username.trim(), password });
  }
  async signup(input: SignupData): Promise<void> {
    const { username, name, email, picture, password, cuisine, vegetarian, newsletter } = input;
    await this.db.mutate('POST', 'register', {
      username,
      name,
      email,
      picture,
      password,
      card: {
        holder: name,
        last4: input.cardNumber.replace(/\s/g, '').slice(-4),
        expiry: input.expiry,
      },
      preferences: { ...DEFAULT_PREFERENCES, cuisine, vegetarian, newsletter },
    });
  }
  async logout(): Promise<void> {
    await this.db.request('POST', 'logout');
    this.db.clearPrivateState();
    await this.db.initialize();
  }
  updateProfile(patch: Partial<Pick<User, 'name' | 'email' | 'picture' | 'preferences' | 'card'>>) {
    return this.db.mutate('PATCH', 'profile', patch);
  }
  async deleteProfile(password: string): Promise<void> {
    await this.db.request('DELETE', 'profile', { password });
    this.db.clearPrivateState();
    await this.db.initialize();
  }
  updateAccess(id: string, role: Role, active: boolean) {
    return this.db.mutate('PATCH', 'users/' + encodeURIComponent(id) + '/access', { role, active });
  }
  home(): string {
    switch (this.user()?.role) {
      case 'student':
        return '/student';
      case 'chef':
        return '/chef';
      case 'accounting':
      case 'admin':
        return '/operations';
      default:
        return '/';
    }
  }
}
