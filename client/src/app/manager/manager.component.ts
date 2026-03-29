import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Employee, EmployeeRole } from '../models/employee.model';
import { TaskItem } from '../models/task.model';
import { EmployeeService } from '../services/employee.service';
import { AuthService } from '../services/auth.service';

type ManagerNavView = 'dashboard' | 'employees' | 'projects' | 'assign' | 'profile';
type EmployeeSortField = 'firstName' | 'age';
type ThemeMode = 'dark' | 'light';

interface ProfileFormValue {
  id: number | null;
  empId: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  dob: string;
  contactNumber: string;
  location: string;
  gender: string;
  profilePic: string;
  role: EmployeeRole;
  managerId: number | null;
  approved: boolean;
  removalRequested: boolean;
}

@Component({
  selector: 'app-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manager.component.html',
  styleUrl: './manager.component.css'
})
export class ManagerComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly pageSize = 5;

  activeNav = signal<ManagerNavView>('dashboard');
  theme = signal<ThemeMode>('dark');
  isSidebarCollapsed = signal(false);
  searchQuery = signal('');
  currentPage = signal(1);
  sortField = signal<EmployeeSortField>('firstName');
  sortDirection = signal<'asc' | 'desc'>('asc');
  roleFilter = signal<'ALL' | EmployeeRole>('ALL');
  ageFilter = signal<'ALL' | '18-25' | '26-35' | '36-45' | '46+'>('ALL');
  locationFilter = signal('ALL');
  feedback = signal('');
  isEditingProfile = signal(false);

  employeeList = signal<Employee[]>([]);
  teamMembers = signal<Employee[]>([]);
  tasks = signal<TaskItem[]>([]);
  profile = signal<Employee | null>(null);
  profileForm: ProfileFormValue = this.createEmptyProfileForm();
  taskForm = {
    employeeIdentifier: '',
    title: '',
    description: ''
  };

  readonly menuItems = [
    { label: 'Dashboard', icon: 'fa-solid fa-house', view: 'dashboard' as const },
    { label: 'Employees', icon: 'fa-solid fa-users', view: 'employees' as const },
    { label: 'Team', icon: 'fa-solid fa-people-group', view: 'projects' as const },
    { label: 'Task Management', icon: 'fa-solid fa-list-check', view: 'assign' as const },
    { label: 'Profile', icon: 'fa-solid fa-id-card', view: 'profile' as const }
  ];

  availableLocations = computed(() => {
    const locations = this.employeeList()
      .map((employee) => employee.location?.trim())
      .filter((location): location is string => Boolean(location));

    return Array.from(new Set(locations)).sort((left, right) => left.localeCompare(right));
  });

  filteredEmployees = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const role = this.roleFilter();
    const ageRange = this.ageFilter();
    const location = this.locationFilter();
    const direction = this.sortDirection();
    const sortField = this.sortField();

    const filtered = this.employeeList().filter((employee) => {
      const fullName = `${employee.firstName} ${employee.lastName}`.toLowerCase();
      const matchesQuery = !query
        || fullName.includes(query)
        || employee.username.toLowerCase().includes(query)
        || employee.email.toLowerCase().includes(query)
        || employee.empId.toLowerCase().includes(query);

      const matchesRole = role === 'ALL' || employee.role === role;
      const matchesLocation = location === 'ALL' || employee.location === location;
      const matchesAge = this.matchesAgeRange(this.getAge(employee.dob), ageRange);

      return matchesQuery && matchesRole && matchesLocation && matchesAge;
    });

    return [...filtered].sort((left, right) => {
      const leftValue = sortField === 'age'
        ? this.getAge(left.dob)
        : `${left.firstName} ${left.lastName}`.toLowerCase();
      const rightValue = sortField === 'age'
        ? this.getAge(right.dob)
        : `${right.firstName} ${right.lastName}`.toLowerCase();

      if (sortField === 'age') {
        return direction === 'asc'
          ? Number(leftValue) - Number(rightValue)
          : Number(rightValue) - Number(leftValue);
      }

      return direction === 'asc'
        ? String(leftValue).localeCompare(String(rightValue))
        : String(rightValue).localeCompare(String(leftValue));
    });
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filteredEmployees().length / this.pageSize)));

  paginatedEmployees = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredEmployees().slice(start, start + this.pageSize);
  });

  pendingTasks = computed(() => this.tasks().filter((task) => task.status === 'PENDING'));
  completedTasks = computed(() => this.tasks().filter((task) => task.status === 'COMPLETED'));

  dashboardStats = computed(() => [
    { label: 'Employees', value: this.employeeList().length },
    { label: 'My Team', value: this.teamMembers().length },
    { label: 'Pending Tasks', value: this.pendingTasks().length },
    { label: 'Completed Tasks', value: this.completedTasks().length }
  ]);

  ngOnInit(): void {
    this.refreshAll();
  

  }





  refreshAll(): void {
    this.loadEmployees();
    this.loadProfile();
    this.loadTeam();
    this.loadTasks();
  }



  loadEmployees(): void {
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => this.employeeList.set(employees),
      error: (error: unknown) => {
        console.error('Failed to load employees', error);
        this.feedback.set('Unable to load employees.');
      }
    });
  }

  loadProfile(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }

    this.employeeService.getManagerProfile(session.id).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.profileForm = this.toFormValue(profile);
      },
      error: (error: unknown) => console.error('Failed to load manager profile', error)
    });
  }

  loadTeam(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }

    this.employeeService.getManagerTeam(session.id).subscribe({
      next: (team) => this.teamMembers.set(team),
      error: (error: unknown) => console.error('Failed to load team', error)
    });
  }

  loadTasks(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }

    this.employeeService.getManagerTasks(session.id).subscribe({
      next: (tasks) => this.tasks.set(tasks),
      error: (error: unknown) => console.error('Failed to load tasks', error)
    });
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
    this.currentPage.set(1);
  }

  setRoleFilter(value: string): void {
    this.roleFilter.set((value as 'ALL' | EmployeeRole) || 'ALL');
    this.currentPage.set(1);
  }

  setAgeFilter(value: string): void {
    this.ageFilter.set((value as 'ALL' | '18-25' | '26-35' | '36-45' | '46+') || 'ALL');
    this.currentPage.set(1);
  }

  setLocationFilter(value: string): void {
    this.locationFilter.set(value || 'ALL');
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.roleFilter.set('ALL');
    this.ageFilter.set('ALL');
    this.locationFilter.set('ALL');
    this.currentPage.set(1);
  }

  toggleSort(field: EmployeeSortField): void {
    if (this.sortField() === field) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
  }

  sortIndicator(field: EmployeeSortField): string {
    if (this.sortField() !== field) {
      return '-';
    }
    return this.sortDirection() === 'asc' ? '^' : 'v';
  }

  goToPreviousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
    }
  }

  goToNextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((page) => page + 1);
    }
  }

  assignTask(): void {
    const session = this.authService.getSession();
    if (!session) {
      this.feedback.set('Login again to assign tasks.');
      return;
    }

    if (!this.taskForm.employeeIdentifier || !this.taskForm.title || !this.taskForm.description) {
      this.feedback.set('Please fill employee, title, and description.');
      return;
    }

    this.employeeService.assignTask({
      managerId: session.id,
      employeeIdentifier: this.taskForm.employeeIdentifier,
      title: this.taskForm.title,
      description: this.taskForm.description
    }).subscribe({
      next: () => {
        this.feedback.set('Task assigned successfully.');
        this.taskForm = { employeeIdentifier: '', title: '', description: '' };
        this.loadTasks();
      },
      error: (error: any) => {
        this.feedback.set(error?.error?.message || 'Task assignment failed.');
      }
    });
  }

  requestRemoval(employeeId: number): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }

    this.employeeService.requestEmployeeRemoval(session.id, employeeId).subscribe({
      next: () => {
        this.feedback.set('Removal request sent to HR.');
        this.loadTeam();
      },
      error: (error: any) => {
        this.feedback.set(error?.error?.message || 'Could not request removal.');
      }
    });
  }

  startProfileEdit(): void {
    const profile = this.profile();
    if (!profile) {
      return;
    }
    this.profileForm = this.toFormValue(profile);
    this.isEditingProfile.set(true);
  }

  cancelProfileEdit(): void {
    const profile = this.profile();
    if (profile) {
      this.profileForm = this.toFormValue(profile);
    }
    this.isEditingProfile.set(false);
  }

  saveProfile(): void {
    if (!this.profileForm.id) {
      return;
    }

    this.employeeService.updateManagerProfile(this.profileForm.id, this.toEmployeePayload(this.profileForm)).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.profileForm = this.toFormValue(profile);
        this.authService.syncSessionFromEmployee(profile);
        this.isEditingProfile.set(false);
        this.feedback.set('Profile updated successfully.');
      },
      error: (error: any) => {
        this.feedback.set(error?.error?.message || 'Could not update profile.');
      }
    });
  }

  exportPdf(): void {
    this.employeeService.downloadPdf().subscribe({
      next: (blob) => this.saveFile(blob, 'employees.pdf'),
      error: (error: unknown) => console.error('PDF export failed', error)
    });
  }

  exportExcel(): void {
    this.employeeService.downloadExcel().subscribe({
      next: (blob) => this.saveFile(blob, 'employees.xlsx'),
      error: (error: unknown) => console.error('Excel export failed', error)
    });
  }

  getAge(dob: string): number {
    if (!dob) {
      return 0;
    }

    const birthDate = new Date(dob);
    if (Number.isNaN(birthDate.getTime())) {
      return 0;
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
      age -= 1;
    }

    return age;
  }

  toggleTheme(): void {
    this.theme.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed.update((value) => !value);
  }

  signOut(): void {
    this.authService.clearSession();
    this.router.navigate(['/auth']);
  }

  private matchesAgeRange(age: number, range: 'ALL' | '18-25' | '26-35' | '36-45' | '46+'): boolean {
    if (range === 'ALL') {
      return true;
    }
    if (range === '18-25') {
      return age >= 18 && age <= 25;
    }
    if (range === '26-35') {
      return age >= 26 && age <= 35;
    }
    if (range === '36-45') {
      return age >= 36 && age <= 45;
    }
    return age >= 46;
  }

  private createEmptyProfileForm(): ProfileFormValue {
    return {
      id: null,
      empId: '',
      firstName: '',
      lastName: '',
      username: '',
      email: '',
      dob: '',
      contactNumber: '',
      location: '',
      gender: '',
      profilePic: '',
      role: 'MANAGER',
      managerId: null,
      approved: true,
      removalRequested: false
    };
  }

  private toFormValue(employee: Employee): ProfileFormValue {
    return {
      id: employee.id,
      empId: employee.empId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      username: employee.username,
      email: employee.email,
      dob: employee.dob,
      contactNumber: employee.contactNumber,
      location: employee.location,
      gender: employee.gender ?? '',
      profilePic: employee.profilePic ?? '',
      role: employee.role,
      managerId: employee.managerId ?? null,
      approved: employee.approved !== false,
      removalRequested: employee.removalRequested === true
    };
  }

  private toEmployeePayload(form: ProfileFormValue): Employee {
    return {
      id: form.id ?? 0,
      empId: form.empId,
      firstName: form.firstName,
      lastName: form.lastName,
      username: form.username,
      email: form.email,
      dob: form.dob,
      contactNumber: form.contactNumber,
      location: form.location,
      gender: form.gender,
      profilePic: form.profilePic,
      role: form.role,
      managerId: form.managerId,
      approved: form.approved,
      removalRequested: form.removalRequested
    };
  }

  private saveFile(blob: Blob, fileName: string): void {
    if (typeof document === 'undefined') {
      return;
    }

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
