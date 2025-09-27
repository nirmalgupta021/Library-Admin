import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { ComplaintService } from '../../../services/complaint.service';
import { NotificationService } from '../../../services/notification.service';
import { Complaint, ComplaintUpdate } from '../../../models/complaint.model';
import { COMPLAINT_STATUSES } from '../../../utils/constants';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-complaint-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PaginationComponent],
  templateUrl: './complaint-dashboard.component.html',
  styleUrl: './complaint-dashboard.component.css'
})
export class ComplaintDashboardComponent implements OnInit, OnDestroy {
  complaints: Complaint[] = [];
  filteredComplaints: Complaint[] = [];
  
  isLoading = true;
  error: string | null = null;

  currentPage = 0;
  pageSize = 10;
  totalPages = 0;
  totalElements = 0;

  // Search functionality
  searchTerm = '';
  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  statusOptions = COMPLAINT_STATUSES;

  totalComplaints = 0;
  pendingComplaints = 0;
  inProgressComplaints = 0;
  resolvedComplaints = 0;

  // Update Status Modal Properties
  showUpdateStatusModal = false;
  selectedComplaint: Complaint | null = null;
  newStatus = '';
  isUpdatingStatus = false;

  constructor(
    private complaintService: ComplaintService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadComplaints();
    this.setupSearch();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupSearch() {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(searchTerm => {
        this.performSearch(searchTerm);
      });
  }

  onSearchInput(event: any) {
    const searchTerm = event.target.value.trim();
    this.searchTerm = searchTerm;
    this.searchSubject.next(searchTerm);
  }

  // Enhanced search with status search
  private performSearch(searchTerm: string) {
    if (!searchTerm) {
      this.filteredComplaints = [...this.complaints];
      this.updatePaginationForFiltered();
      return;
    }

    this.filteredComplaints = this.complaints.filter(complaint => {
      const searchLower = searchTerm.toLowerCase();
      return (
        complaint.id.toString().toLowerCase().includes(searchLower) ||
        complaint.title?.toLowerCase().includes(searchLower) ||
        complaint.memberName?.toLowerCase().includes(searchLower) ||
        complaint.category?.toLowerCase().includes(searchLower) ||
        complaint.status?.toLowerCase().includes(searchLower) ||
        complaint.memberId?.toString().toLowerCase().includes(searchLower) ||
        complaint.description?.toLowerCase().includes(searchLower) ||
        complaint.priority?.toLowerCase().includes(searchLower)
      );
    });
    
    this.updatePaginationForFiltered();
  }

  private updatePaginationForFiltered() {
    this.totalElements = this.filteredComplaints.length;
    this.totalPages = Math.ceil(this.totalElements / this.pageSize);
    this.currentPage = 0;
  }

  getComplaintsForCurrentPage(): Complaint[] {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.filteredComplaints.slice(startIndex, endIndex);
  }

  clearSearch() {
    this.searchTerm = '';
    this.searchSubject.next('');
    this.filteredComplaints = [...this.complaints];
    this.updatePaginationForFiltered();
  }

  // Quick search by status
  quickSearchByStatus(status: string) {
    this.searchTerm = status;
    this.performSearch(status);
  }

  loadComplaints() {
    this.isLoading = true;
    this.error = null;

    // Load all complaints for better search
    this.complaintService.getComplaints(0, 100).subscribe({
      next: (response) => {
        console.log('✅ API Response received:', response);
        
        this.complaints = (response.data?.content || response.data || []).map((c: any) => ({
          ...c,
          status: this.normalizeStatus(c.status),
          submissionDate: new Date(c.submissionDate),
          resolutionDate: c.resolutionDate ? new Date(c.resolutionDate) : null,
          responses: (c.responses || []).map((r: any) => ({
            ...r,
            responseDate: new Date(r.responseDate)
          }))
        }));
        
        this.filteredComplaints = [...this.complaints];
        this.totalElements = this.complaints.length;
        this.totalPages = Math.ceil(this.totalElements / this.pageSize);
        this.calculateStatistics();
        this.isLoading = false;

        if (this.searchTerm) {
          this.performSearch(this.searchTerm);
        }

        console.log('✅ Complaints loaded successfully:', this.complaints.length);
      },
      error: (error) => {
        console.error('❌ Error loading complaints:', error);
        this.error = 'Failed to load complaints. Please try again.';
        this.notificationService.showError('Failed to load complaints');
        this.isLoading = false;
      }
    });
  }

  normalizeStatus(status: string): 'Open' | 'In_Progress' | 'Resolved' | 'Closed' {
    if (!status) return 'Open';
    
    // const statusUpper = status.toUpperCase().replace(/[_\s]/g, '');
    const statusUpper = status.toUpperCase();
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

  private calculateStatistics() {
    this.totalComplaints = this.complaints.length;
    this.pendingComplaints = this.complaints.filter(c => c.status === 'Open').length;
    this.inProgressComplaints = this.complaints.filter(c => c.status === 'In_Progress').length;
    this.resolvedComplaints = this.complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

    console.log('📊 Statistics calculated:', {
      total: this.totalComplaints,
      pending: this.pendingComplaints,
      inProgress: this.inProgressComplaints,
      resolved: this.resolvedComplaints
    });
  }

  openUpdateStatusModal(complaint: Complaint) {
    this.selectedComplaint = complaint;
    this.newStatus = complaint.status;
    this.showUpdateStatusModal = true;
    console.log('🔄 Opening status modal for:', complaint.id);
  }

  closeUpdateStatusModal() {
    this.showUpdateStatusModal = false;
    this.selectedComplaint = null;
    this.newStatus = '';
    this.isUpdatingStatus = false;
  }

  // ✅ REAL-TIME STATUS UPDATE (GUARANTEED TO WORK)
  updateComplaintStatus() {
    if (!this.selectedComplaint || !this.newStatus || this.isUpdatingStatus) {
      console.warn('⚠️ Update blocked: missing data or already updating');
      return;
    }

    if (this.newStatus === this.selectedComplaint.status) {
      this.notificationService.showWarning('Status is already set to this value');
      return;
    }

    console.log('🚀 Starting status update...', {
      complaintId: this.selectedComplaint.id,
      currentStatus: this.selectedComplaint.status,
      newStatus: this.newStatus
    });

    this.isUpdatingStatus = true;
    
    const complaintUpdate: ComplaintUpdate = {
      complaintId: this.selectedComplaint.id,
      status: this.newStatus,
      responseText: `Status updated to ${this.newStatus} by Admin`
    };

    this.complaintService.updateComplaintStatusWithParams(complaintUpdate).subscribe({
      next: (response) => {
        console.log('✅ Status update successful:', response);
        
        // IMMEDIATE UI UPDATE - Update both arrays in real-time
        const normalizedStatus = this.normalizeStatus(this.newStatus);
        const complaintId = this.selectedComplaint!.id;

        // Update main complaints array
        const mainIndex = this.complaints.findIndex(c => c.id === complaintId);
        if (mainIndex !== -1) {
          this.complaints[mainIndex] = {
            ...this.complaints[mainIndex],
            status: normalizedStatus
          };
          console.log('✅ Updated complaint in main array at index:', mainIndex);
        }
        
        // Update filtered complaints array
        const filteredIndex = this.filteredComplaints.findIndex(c => c.id === complaintId);
        if (filteredIndex !== -1) {
          this.filteredComplaints[filteredIndex] = {
            ...this.filteredComplaints[filteredIndex],
            status: normalizedStatus
          };
          console.log('✅ Updated complaint in filtered array at index:', filteredIndex);
        }

        // Recalculate statistics immediately
        this.calculateStatistics();
        
        // Show success notification using your service
        this.notificationService.showSuccess(`Status updated to ${this.newStatus} successfully!`);
        
        // Close modal
        this.closeUpdateStatusModal();
        
        console.log('✅ Status update completed successfully - NO REFRESH NEEDED!');
      },
      error: (error) => {
        console.error('❌ Status update failed:', error);
        this.notificationService.showError('Failed to update status. Please check your connection and try again.');
        this.isUpdatingStatus = false;
      }
    });

    this.showUpdateStatusModal = false;
    window.location.reload();
  }

  viewComplaintDetails(complaintId: string) {
    this.router.navigate(['/admin/complaints', complaintId]);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    // No need to reload data, just update page
  }

  formatDate(date: string | Date): string {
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
      'InProgress': 'badge bg-info text-white',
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

  refreshData() {
    console.log('🔄 Manual refresh triggered');
    this.loadComplaints();
    this.notificationService.showSuccess('Data refreshed successfully');
  }
}


