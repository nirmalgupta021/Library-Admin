export interface Complaint {
  id: string;
  memberId: any;
  memberName: string;
  category: string;
  title: string;
  description: string;
  contactPreference: 'Phone' | 'Email';
  submissionDate: Date;
  status: "Open" | "In_Progress" | "Resolved" | "Closed";
  assignedTo?: string;
  priority: 'Low' | 'Medium' | 'High';
  responses: ComplaintResponse[];
  resolutionDate?: Date;
  resolutionNotes?: string;
}

export interface ComplaintResponse {
  id: string;
  respondedBy: string;
  responseText: string;
  responseDate: Date;
  isFromAdmin: boolean;
}

export interface ComplaintUpdate {
  complaintId: string;
  status: string;
  responseText: string; // required string, not optional or undefined
  assignedTo?: string;
  priority?: string;
}

export interface ApiResponse<T>{
  sussess:string;
  message:string;
  data: T;
}

export const COMPLAINT_STATUSES = ['Open', 'In_Progress', 'Resolved', 'Closed'];
