import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Employee, EmployeeRole } from '../models/employee.model';
import { EmployeeService } from '../services/employee.service';
import { AuthService } from '../services/auth.service';

type HrNavView = 'dashboard' | 'employees' | 'assign' | 'approvals' | 'profile';
type EmployeeSortField = 'firstName' | 'age';
type ThemeMode = 'dark' | 'light';

interface EmployeeFormValue {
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
  password: string;
}

@Component({
  selector: 'app-hr',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr.component.html',
  styleUrl: './hr.component.css'
})
export class HrComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private feedbackTimeoutId: ReturnType<typeof setTimeout> | null = null;

  readonly pageSize = 5;

  activeNav = signal<HrNavView>('dashboard');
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

  employeeList = signal<Employee[]>([]);
  managers = signal<Employee[]>([]);
  pendingApprovals = signal<Employee[]>([]);
  removalRequests = signal<Employee[]>([]);
  profile = signal<Employee | null>(null);

  showEmployeeForm = signal(false);
  employeeFormMode = signal<'add' | 'edit'>('add');
  isEditingProfile = signal(false);

  assignManagerForm = {
    managerEmpId: '',
    employeeEmpId: ''
  };

  employeeForm: EmployeeFormValue = this.createEmptyEmployeeForm();
  profileForm: EmployeeFormValue = this.createEmptyEmployeeForm();

  readonly menuItems = [
    { label: 'Dashboard', icon: 'fa-solid fa-house', view: 'dashboard' as const },
    { label: 'Employees', icon: 'fa-solid fa-users', view: 'employees' as const },
    { label: 'Assign Manager', icon: 'fa-solid fa-diagram-project', view: 'assign' as const },
    { label: 'Approvals', icon: 'fa-solid fa-user-check', view: 'approvals' as const },
    { label: 'Profile', icon: 'fa-solid fa-id-card', view: 'profile' as const }
  ];

  availableLocations = computed(() => {
    const locations = this.employeeList()
      .map((employee) => employee.location?.trim())
      .filter((location): location is string => Boolean(location));

    return Array.from(new Set(locations)).sort((left, right) => left.localeCompare(right));
  });

  assignableEmployees = computed(() =>
    this.employeeList().filter((employee) => employee.role === 'EMPLOYEE')
  );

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

  dashboardStats = computed(() => [
    { label: 'Employees', value: this.employeeList().length },
    { label: 'Managers', value: this.managers().length },
    { label: 'New Joiners', value: this.pendingApprovals().length },
    { label: 'Removal Requests', value: this.removalRequests().length }
  ]);

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadEmployees();
    this.loadManagers();
    this.loadPendingApprovals();
    this.loadRemovalRequests();
    this.loadProfile();
  }

  loadEmployees(): void {
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.employeeList.set(employees);
        this.currentPage.set(Math.min(this.currentPage(), this.totalPages()));
      },
      error: (error: unknown) => {
        console.error('Failed to load employees', error);
        this.setFeedback('Unable to load employees right now.');
      }
    });
  }

  loadManagers(): void {
    this.employeeService.getManagers().subscribe({
      next: (managers) => this.managers.set(managers),
      error: (error: unknown) => console.error('Failed to load managers', error)
    });
  }

  loadPendingApprovals(): void {
    this.employeeService.getPendingApprovals().subscribe({
      next: (users) => this.pendingApprovals.set(users),
      error: (error: unknown) => console.error('Failed to load pending approvals', error)
    });
  }

  loadRemovalRequests(): void {
    this.employeeService.getRemovalRequests().subscribe({
      next: (users) => this.removalRequests.set(users),
      error: (error: unknown) => console.error('Failed to load removal requests', error)
    });
  }

  loadProfile(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }

    this.employeeService.getHrProfile(session.id).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.profileForm = this.toFormValue(profile);
      },
      error: (error: unknown) => console.error('Failed to load HR profile', error)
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

  openAddEmployeeForm(): void {
    this.employeeFormMode.set('add');
    this.employeeForm = this.createEmptyEmployeeForm();
    this.showEmployeeForm.set(true);
  }

  openEditEmployeeForm(employee: Employee): void {
    this.employeeFormMode.set('edit');
    this.employeeForm = this.toFormValue(employee);
    this.showEmployeeForm.set(true);
  }

  closeEmployeeForm(): void {
    this.showEmployeeForm.set(false);
    this.employeeForm = this.createEmptyEmployeeForm();
  }

  saveEmployee(): void {
    if (!this.employeeForm.firstName || !this.employeeForm.empId || !this.employeeForm.username || !this.employeeForm.email) {
      this.setFeedback('Employee ID, name, username, and email are required.');
      return;
    }

    const payload = this.toEmployeePayload(this.employeeForm);

    if (this.employeeFormMode() === 'add') {
      if (!this.employeeForm.password) {
        this.setFeedback('Password is required while adding a new employee.');
        return;
      }

      this.employeeService.addEmployee(payload).subscribe({
        next: () => {
          this.setFeedback('Employee added successfully.');
          this.closeEmployeeForm();
          this.loadEmployees();
        },
        error: (error: any) => {
          this.setFeedback(error?.error?.message || 'Could not add employee.');
        }
      });
      return;
    }

    if (!this.employeeForm.id) {
      return;
    }

    this.employeeService.updateEmployee(this.employeeForm.id, payload).subscribe({
      next: () => {
        this.setFeedback('Employee updated successfully.');
        this.closeEmployeeForm();
        this.loadEmployees();
      },
      error: (error: any) => {
        this.setFeedback(error?.error?.message || 'Could not update employee.');
      }
    });
  }

  deleteEmployee(employeeId: number): void {
    this.employeeService.deleteEmployee(employeeId).subscribe({
      next: () => {
        this.setFeedback('Employee deleted successfully.');
        this.loadEmployees();
        this.loadRemovalRequests();
      },
      error: (error: any) => {
        this.setFeedback(error?.error?.message || 'Could not delete employee.');
      }
    });
  }

  approveEmployee(userId: number): void {
    this.employeeService.approveEmployee(userId).subscribe({
      next: () => {
        this.setFeedback('Employee approved successfully.');
        this.loadEmployees();
        this.loadPendingApprovals();
      },
      error: (error: any) => {
        this.setFeedback(error?.error?.message || 'Approval failed.');
      }
    });
  }

  // approveRemoval(userId: number): void {
  //   this.employeeService.approveRemoval(userId).subscribe({
  //     next: () => {
  //       this.feedback.set('Removal request approved and employee deleted.');
  //       this.loadEmployees();
  //       this.loadRemovalRequests();
  //     },
  //     error: (error: any) => {
  //       this.feedback.set(error?.error?.message || 'Could not approve removal.');
  //     }
  //   });
  // }

  assignManager(): void {
    if (!this.assignManagerForm.managerEmpId || !this.assignManagerForm.employeeEmpId) {
      this.setFeedback('Please select both manager and employee.');
      return;
    }

    this.employeeService.assignManager(this.assignManagerForm).subscribe({
      next: () => {
        this.setFeedback('Manager assigned successfully.');
        this.assignManagerForm = { managerEmpId: '', employeeEmpId: '' };
        this.loadEmployees();
      },
      error: (error: any) => {
        this.setFeedback(error?.error?.message || 'Could not assign manager.');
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

    this.employeeService.updateHrProfile(this.profileForm.id, this.toEmployeePayload(this.profileForm)).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.profileForm = this.toFormValue(profile);
        this.authService.syncSessionFromEmployee(profile);
        this.isEditingProfile.set(false);
        this.setFeedback('Profile updated successfully.');
      },
      error: (error: any) => {
        this.setFeedback(error?.error?.message || 'Could not update profile.');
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

  private createEmptyEmployeeForm(): EmployeeFormValue {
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
      role: 'EMPLOYEE',
      managerId: null,
      approved: true,
      removalRequested: false,
      password: ''
    };
  }

  private toFormValue(employee: Employee): EmployeeFormValue {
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
      removalRequested: employee.removalRequested === true,
      password: ''
    };
  }

  private toEmployeePayload(form: EmployeeFormValue): Employee {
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
      removalRequested: form.removalRequested,
      password: form.password || null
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
    this.setFeedback(`${fileName} exported successfully.`);
  }

  private setFeedback(message: string): void {
    this.feedback.set(message);

    if (this.feedbackTimeoutId) {
      clearTimeout(this.feedbackTimeoutId);
    }

    this.feedbackTimeoutId = setTimeout(() => {
      this.feedback.set('');
      this.feedbackTimeoutId = null;
    }, 1000);
  }
}
