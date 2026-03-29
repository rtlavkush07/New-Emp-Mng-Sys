export type EmployeeRole = 'HR' | 'MANAGER' | 'EMPLOYEE';

export interface Employee {
  id: number;
  empId: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  dob: string;
  contactNumber: string;
  location: string;
  gender?: string | null;
  profilePic?: string | null;
  role: EmployeeRole;
  managerId?: number | null;
  approved?: boolean | null;
  removalRequested?: boolean | null;
  password?: string | null;
}
