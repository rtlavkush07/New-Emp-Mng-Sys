import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Employee } from '../models/employee.model';
import { TaskItem } from '../models/task.model';
import { EmployeeTeamResponse } from '../models/team-response.model';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private http = inject(HttpClient);
  private employeeBaseUrl = 'http://localhost:8080/api/employees';
  private hrBaseUrl = 'http://localhost:8080/api/hr';
  private managerBaseUrl = 'http://localhost:8080/api/manager';

  getAllEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.employeeBaseUrl}/getAllUsers`);
    // return this.http.get<Employee[]>(`${this.employeeBaseUrl}/approved`);
  }

  getManagers(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.hrBaseUrl}/managers`);
  }

  getPendingApprovals(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.hrBaseUrl}/pending-approvals`);
  }

  getRemovalRequests(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.hrBaseUrl}/removal-requests`);
  }

  approveEmployee(id: number): Observable<Employee> {
    return this.http.put<Employee>(`${this.hrBaseUrl}/approve/${id}`, {});
  }

  // approveRemoval(id: number): Observable<void> {
  //   return this.http.delete<void>(`${this.hrBaseUrl}/removal-requests/${id}`);
  // }

  assignManager(payload: { managerEmpId: string; employeeEmpId: string }): Observable<Employee> {
    return this.http.post<Employee>(`${this.hrBaseUrl}/assign-manager`, payload);
  }

  addEmployee(payload: Employee): Observable<Employee> {
    return this.http.post<Employee>(`${this.hrBaseUrl}/addUser`, payload);
  }

  updateEmployee(id: number, payload: Employee): Observable<Employee> {
    return this.http.put<Employee>(`${this.hrBaseUrl}/updateUser/${id}`, payload);
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http.delete<void>(`${this.hrBaseUrl}/${id}`);
  }

  getHrProfile(id: number): Observable<Employee> {
    return this.http.get<Employee>(`${this.hrBaseUrl}/profile/${id}`);
  }

  updateHrProfile(id: number, payload: Employee): Observable<Employee> {
    return this.http.put<Employee>(`${this.hrBaseUrl}/profile/${id}`, payload);
  }

  getManagerProfile(id: number): Observable<Employee> {
    return this.http.get<Employee>(`${this.managerBaseUrl}/profile/${id}`);
  }

  updateManagerProfile(id: number, payload: Employee): Observable<Employee> {
    return this.http.put<Employee>(`${this.managerBaseUrl}/profile/${id}`, payload);
  }

  getEmployeeProfile(id: number): Observable<Employee> {
    return this.http.get<Employee>(`${this.employeeBaseUrl}/profile/${id}`);
  }

  updateEmployeeProfile(id: number, payload: Employee): Observable<Employee> {
    return this.http.put<Employee>(`${this.employeeBaseUrl}/profile/${id}`, payload);
  }

  getManagerTeam(managerId: number): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.managerBaseUrl}/team/${managerId}`);
  }

  requestEmployeeRemoval(managerId: number, employeeId: number): Observable<Employee> {
    return this.http.put<Employee>(`${this.managerBaseUrl}/team/${managerId}/request-removal/${employeeId}`, {});
  }

  getEmployeeTeam(employeeId: number): Observable<EmployeeTeamResponse> {
    return this.http.get<EmployeeTeamResponse>(`${this.employeeBaseUrl}/team/${employeeId}`);
  }

  assignTask(payload: {
    managerId: number;
    employeeIdentifier: string;
    title: string;
    description: string;
  }): Observable<TaskItem> {
    return this.http.post<TaskItem>(`${this.managerBaseUrl}/tasks`, payload);
  }

  getManagerTasks(managerId: number): Observable<TaskItem[]> {
    return this.http.get<TaskItem[]>(`${this.managerBaseUrl}/tasks/${managerId}`);
  }

  getEmployeeTasks(employeeId: number): Observable<TaskItem[]> {
    return this.http.get<TaskItem[]>(`${this.employeeBaseUrl}/tasks/${employeeId}`);
  }

  completeTask(taskId: number): Observable<TaskItem> {
    return this.http.put<TaskItem>(`${this.employeeBaseUrl}/tasks/${taskId}/complete`, {});
  }

  uploadProfileImage(file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>('http://localhost:8080/api/uploads/profile-image', formData);
  }

  downloadPdf(): Observable<Blob> {
    return this.http.get(`${this.employeeBaseUrl}/export/pdf`, { responseType: 'blob' });
  }

  downloadExcel(): Observable<Blob> {
    return this.http.get(`${this.employeeBaseUrl}/export/excel`, { responseType: 'blob' });
  }
}
