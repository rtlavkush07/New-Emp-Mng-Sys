import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { UserSession } from '../models/session.model';
import { Employee } from '../models/employee.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly sessionKey = 'ems_session';

  private baseUrl = 'http://localhost:8080/api/auth';

  constructor(private http: HttpClient) {}

  login(data: any) {
    return this.http.post<UserSession>(`${this.baseUrl}/login`, data).pipe(
      tap((session) => this.storeSession(session))
    );
  }

  register(data: any) {
    return this.http.post(`${this.baseUrl}/register`, data);
  }

  uploadProfileImage(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>('http://localhost:8080/api/uploads/profile-image', formData);
  }

  storeSession(session: UserSession): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(this.sessionKey, JSON.stringify(session));
  }

  getSession(): UserSession | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const rawSession = localStorage.getItem(this.sessionKey);
    return rawSession ? (JSON.parse(rawSession) as UserSession) : null;
  }

  clearSession(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.removeItem(this.sessionKey);
  }

  syncSessionFromEmployee(employee: Employee): void {
    const session = this.getSession();
    if (!session || session.id !== employee.id) {
      return;
    }

    this.storeSession({
      ...session,
      firstName: employee.firstName,
      lastName: employee.lastName,
      username: employee.username,
      email: employee.email,
      empId: employee.empId,
      gender: employee.gender,
      profilePic: employee.profilePic,
      role: employee.role,
      approved: employee.approved ?? session.approved
    });
  }
}
