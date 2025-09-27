import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ComplaintService } from '../../../services/complaint.service';
import { NotificationService } from '../../../services/notification.service';
import { Complaint, ComplaintUpdate } from '../../../models/complaint.model';
import { COMPLAINT_STATUSES } from '../../../utils/constants';

@Component({
  selector: 'app-complaint-details',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  templateUrl: './complaint-details.component.html',
  styleUrl: './complaint-details.component.css'
})
export class ComplaintDetailsComponent implements OnInit {
  complaint: Complaint | null = null;
  isLoading = true;
  error: string | null = null;
  complaintId!: string;

  // Response form
  responseForm!: FormGroup;
  isSubmittingResponse = false;

  // Status update
  statusOptions = COMPLAINT_STATUSES;
  selectedStatus = '';
  isUpdatingStatus = false;

  // Modal states 
  showStatusModal = false;
  showResponseModal = false;

  constructor(
    private complaintService: ComplaintService,
    private notificationService: NotificationService,
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    this.complaintId = this.route.snapshot.params['id'];
    this.initializeResponseForm();
    this.loadComplaintDetails();
  }

  private initializeResponseForm() {
    this.responseForm = this.fb.group({
      responseText: ['', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(1000)
      ]]
    });
  }

  loadComplaintDetails() {
    this.isLoading = true;
    this.error = null;

    console.log('🔄 Loading complaint details for ID:', this.complaintId);

    this.complaintService.getComplaintById(this.complaintId).subscribe({
      next: (response) => {
        console.log('✅ Complaint details loaded:', response);
        
        this.complaint = {
          ...response.data,
          status: this.normalizeStatus(response.data.status),
          submissionDate: new Date(response.data.submissionDate),
          resolutionDate: response.data.resolutionDate ? new Date(response.data.resolutionDate) : null,
          responses: (response.data.responses || []).map((r: any) => ({
            ...r,
            responseDate: new Date(r.responseDate)
          }))
        };
        
        // ✅ FIXED: Null check before accessing complaint.status
        this.selectedStatus = this.complaint?.status || '';
        this.isLoading = false;
        
        console.log('✅ Complaint processed:', this.complaint);
      },
      error: (error) => {
        console.error('❌ Error loading complaint details:', error);
        this.error = 'Failed to load complaint details. Please try again.';
        this.notificationService.showError('Failed to load complaint details');
        this.isLoading = false;
      }
    });
  }

  openResponseModal() {
    this.responseForm.reset();
    this.showResponseModal = true;
    console.log('📝 Opening response modal');
  }

  closeResponseModal() {
    this.showResponseModal = false;
    this.responseForm.reset();
  }

  submitResponse() {
    if (this.responseForm.valid && !this.isSubmittingResponse) {
      this.isSubmittingResponse = true;
      const responseText = this.responseForm.get('responseText')?.value;

      console.log('📤 Submitting response:', responseText);

      this.complaintService.addResponse(this.complaintId, responseText).subscribe({
        next: (response) => {
          console.log('✅ Response added successfully:', response);
          this.notificationService.showSuccess('Response added successfully');
          this.closeResponseModal();
          this.loadComplaintDetails(); // Reload to show new response
          this.isSubmittingResponse = false;
        },
        error: (error) => {
          console.error('❌ Error adding response:', error);
          this.notificationService.showError('Failed to add response. Please try again.');
          this.isSubmittingResponse = false;
        }
      });
    } else {
      this.markFormGroupTouched();
      this.notificationService.showWarning('Please fill in all required fields correctly');
    }
  }

  openStatusModal() {
    // ✅ FIXED: Null check with optional chaining
    this.selectedStatus = this.complaint?.status || '';
    this.showStatusModal = true;
    console.log('🔄 Opening status modal, current status:', this.selectedStatus);
  }

  closeStatusModal() {
    this.showStatusModal = false;
    // ✅ FIXED: Null check with optional chaining
    this.selectedStatus = this.complaint?.status || '';
    this.isUpdatingStatus = false;
  }

  // ✅ REAL-TIME STATUS UPDATE FOR DETAILS (NULL SAFE)
  updateStatus() {
    // ✅ FIXED: Proper null checks
    if (!this.complaint || !this.selectedStatus || this.isUpdatingStatus) {
      console.warn('⚠️ Update blocked: missing data or already updating');
      return;
    }

    if (this.selectedStatus === this.complaint.status) {
      this.notificationService.showWarning('Status is already set to this value');
      return;
    }

    console.log('🚀 Starting status update for complaint details...', {
      complaintId: this.complaint.id,
      currentStatus: this.complaint.status,
      newStatus: this.selectedStatus
    });

    this.isUpdatingStatus = true;
    
    const complaintUpdate: ComplaintUpdate = {
      complaintId: this.complaint.id,
      status: this.selectedStatus,
      responseText: `Status updated to ${this.selectedStatus} by Admin`
    };

    this.complaintService.updateComplaintStatusWithParams(complaintUpdate).subscribe({
      next: (response) => {
        console.log('✅ Status update successful in details:', response);
        
        // ✅ FIXED: Null check before updating complaint
        if (this.complaint) {
          const oldStatus = this.complaint.status;
          this.complaint.status = this.normalizeStatus(this.selectedStatus);
          
          console.log('✅ Updated complaint status from', oldStatus, 'to', this.complaint.status);
          
          // If there's a resolution date and status is resolved/closed, keep it
          if (response.data?.resolutionDate) {
            this.complaint.resolutionDate = new Date(response.data.resolutionDate);
          }
        }
        
        // Show success notification using your service
        this.notificationService.showSuccess(`Status successfully updated to ${this.selectedStatus}!`);
        
        // Close modal
        this.closeStatusModal();
        
        console.log('✅ Status update completed in details - REAL-TIME UPDATE SUCCESSFUL!');
      },
      error: (error) => {
        console.error('❌ Status update failed in details:', error);
        this.notificationService.showError('Failed to update status. Please check your connection and try again.');
        this.isUpdatingStatus = false;
      }
    });
    this.showStatusModal = false;
    window.location.reload();
  }

  normalizeStatus(status: string): 'Open' | 'In_Progress' | 'Resolved' | 'Closed' {
    if (!status) return 'Open';
    
    const statusUpper = status.toUpperCase().replace(/[_\s]/g, '');
    
    switch (statusUpper) {
      case 'OPEN':
        case 'PENDING':
        return 'Open';
      case 'IN_PROGRESS':
        return 'In_Progress';
      case 'RESOLVED':
        return 'Resolved';
      case 'CLOSED':
        return 'Closed';
      default:
        console.warn('Unknown status:', status, 'defaulting to Open');
        return 'Open';
    }
  }

  goBack() {
    this.router.navigate(['/admin/complaints']);
  }

  viewMemberDetails() {
    // ✅ FIXED: Null check before accessing complaint
    if (this.complaint) {
      this.router.navigate(['/admin/members', this.complaint.memberId]);
    }
  }

  getTotalResponses(): number {
    // ✅ FIXED: Optional chaining for null safety
    return this.complaint?.responses?.length || 0;
  }

  getAdminResponsesCount(): number {
    // ✅ FIXED: Optional chaining for null safety
    if (!this.complaint?.responses) return 0;
    return this.complaint.responses.filter(r => r.isFromAdmin).length;
  }

  getResolutionTimeDays(): number {
    // ✅ FIXED: Optional chaining for null safety
    if (!this.complaint?.resolutionDate) return 0;
    const submitted = new Date(this.complaint.submissionDate);
    const resolved = new Date(this.complaint.resolutionDate);
    const diffTime = Math.abs(resolved.getTime() - submitted.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  formatDate(date: Date | string): string {
    if (!date) return '';
    try {
      return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  }

  formatDateOnly(date: Date | string): string {
    if (!date) return '';
    try {
      return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  }

  getStatusBadgeClass(status: string): string {
    const statusClasses: { [key: string]: string } = {
      'Open': 'badge bg-warning text-dark',
      'In_Progress': 'badge bg-info text-white',
      'Resolved': 'badge bg-success text-white',
      'Closed': 'badge bg-secondary text-white'
    };
    return statusClasses[status] || 'badge bg-light text-dark';
  }

  getPriorityBadgeClass(priority: string): string {
    const priorityClasses: { [key: string]: string } = {
      'High': 'badge bg-danger',
      'Medium': 'badge bg-warning text-dark',
      'Low': 'badge bg-success'
    };
    return priorityClasses[priority] || 'badge bg-light text-dark';
  }

  getContactPreferenceIcon(preference: string): string {
    return preference === 'Phone' ? 'fas fa-phone' : 'fas fa-envelope';
  }

  getDaysSinceSubmission(submissionDate: Date | string): number {
    if (!submissionDate) return 0;
    const today = new Date();
    const submitted = new Date(submissionDate);
    const diffTime = Math.abs(today.getTime() - submitted.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  isResolved(): boolean {
    // ✅ FIXED: Optional chaining for null safety
    return this.complaint?.status === 'Resolved' || this.complaint?.status === 'Closed';
  }

  private markFormGroupTouched() {
    Object.keys(this.responseForm.controls).forEach(key => {
      const control = this.responseForm.get(key);
      control?.markAsTouched();
    });
  }

  get responseText() { 
    return this.responseForm.get('responseText'); 
  }

  refreshData() {
    console.log('🔄 Manual refresh triggered for complaint details');
    this.loadComplaintDetails();
    this.notificationService.showSuccess('Data refreshed successfully');
  }
}
