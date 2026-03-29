export type TaskStatus = 'PENDING' | 'COMPLETED';

export interface TaskItem {
  id: number;
  managerId: number;
  managerName: string;
  employeeId: number;
  employeeName: string;
  employeeEmpId: string;
  title: string;
  description: string;
  status: TaskStatus;
}
