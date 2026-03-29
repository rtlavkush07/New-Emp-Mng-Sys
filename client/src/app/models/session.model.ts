import { EmployeeRole } from './employee.model';

export interface UserSession {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  empId: string;
  gender?: string | null;
  profilePic?: string | null;
  role: EmployeeRole;
  approved?: boolean | null;
}
