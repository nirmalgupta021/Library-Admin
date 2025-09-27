import { Component, OnInit } from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DonationService } from '../../../services/donation.service';
import { NotificationService } from '../../../services/notification.service';
import { Donation, DonationDecision } from '../../../models/donation.model';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-donation-requests',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PaginationComponent],
  templateUrl: './donation-requests.component.html',
  styleUrls: ['./donation-requests.component.css']
})
export class DonationRequestsComponent implements OnInit {
  donations: Donation[] = [];
  filteredDonations: Donation[] = [];
  isLoading = false;
  
  // Search and Filters
  searchTerm = '';
  selectedStatus = '';
  selectedDate = '';
  
  // Pagination
  currentPage = 0;
  totalPages = 0;
  pageSize = 9;

  // Statistics
  pendingCount = 0;
  approvedCount = 0;
  totalBooksReceived = 0;

  // Modal functionality
  showApprovalModal = false;
  showRejectionModal = false;
  selectedDonation: Donation | null = null;
  approvalComments = '';
  rejectionComments = '';
  isProcessing = false;

  constructor(
    private donationService: DonationService,
    private notificationService: NotificationService
  ) {}

  ngOnInit() {
    this.loadDonations();
    this.loadStatistics();
  }

  loadDonations() {
    this.isLoading = true;
    
    this.donationService.getDonations().subscribe({
      next: (response) => {
        // Only show PENDING donations in the request component
        this.donations = (response.data || []).filter((donation: Donation) => 
          donation.status === 'Pending' || donation.status === 'PENDING'
        );
        this.applyFilters();
        this.totalPages = Math.ceil(this.filteredDonations.length / this.pageSize);
        this.isLoading = false;
        this.updateCounts();
      },
      error: (error) => {
        console.error('Error loading donations:', error);
        this.notificationService.showError('Failed to load donation requests');
        this.isLoading = false;
      }
    });
  }

  private loadStatistics() {
    this.donationService.getPendingDonationsCount().subscribe({
      next: (response) => this.pendingCount = response.data,
      error: () => this.pendingCount = 0
    });
  }

  private updateCounts() {
    // For statistics, we might want to get all donations to show daily/monthly stats
    this.donationService.getDonations().subscribe({
      next: (response) => {
        const allDonations: Donation[] = response.data || [];
        
        this.approvedCount = allDonations.filter((donation: Donation) => 
          (donation.status === 'Approved' || donation.status === 'APPROVED') && this.isToday(donation.reviewDate)
        ).length;
        
        this.totalBooksReceived = allDonations
          .filter((donation: Donation) => 
            (donation.status === 'Approved' || donation.status === 'APPROVED') && this.isThisMonth(donation.reviewDate)
          )
          .reduce((sum: number, donation: Donation) => sum + (donation.quantity || 0), 0);
      },
      error: () => {
        this.approvedCount = 0;
        this.totalBooksReceived = 0;
      }
    });
  }

  private isToday(date: Date | undefined): boolean {
    if (!date) return false;
    const today = new Date();
    const checkDate = new Date(date);
    return checkDate.toDateString() === today.toDateString();
  }

  private isThisMonth(date: Date | undefined): boolean {
    if (!date) return false;
    const today = new Date();
    const checkDate = new Date(date);
    return checkDate.getMonth() === today.getMonth() && 
           checkDate.getFullYear() === today.getFullYear();
  }

  applyFilters() {
    let filtered: Donation[] = [...this.donations];

    // Apply search filter
    if (this.searchTerm.trim()) {
      const search = this.searchTerm.toLowerCase();
      filtered = filtered.filter((donation: Donation) => 
        donation.memberName?.toLowerCase().includes(search) ||
        donation.bookTitle?.toLowerCase().includes(search) ||
        donation.author?.toLowerCase().includes(search) ||
        donation.id?.toLowerCase().includes(search)
      );
    }

    // Apply status filter - only show Pending for this component
    if (this.selectedStatus && this.selectedStatus !== 'Pending') {
      // If user selects non-pending status, show empty results with message
      filtered = [];
    }

    // Apply date filter
    if (this.selectedDate) {
      const filterDate = new Date(this.selectedDate);
      filtered = filtered.filter((donation: Donation) => {
        if (!donation.submissionDate) return false;
        const donationDate = new Date(donation.submissionDate);
        return donationDate.toDateString() === filterDate.toDateString();
      });
    }

    this.filteredDonations = filtered;
    this.totalPages = Math.ceil(this.filteredDonations.length / this.pageSize);
    
    // Reset to first page when filters change
    if (this.currentPage >= this.totalPages) {
      this.currentPage = 0;
    }
  }

  onSearch() {
    this.currentPage = 0;
    this.applyFilters();
  }

  onStatusChange() {
    this.currentPage = 0;
    this.applyFilters();
  }

  onDateChange() {
    this.currentPage = 0;
    this.applyFilters();
  }

  clearFilters() {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedDate = '';
    this.currentPage = 0;
    this.applyFilters();
  }

  onPageChange(page: number) {
    this.currentPage = page;
  }

  // Get paginated donations for display
  get paginatedDonations(): Donation[] {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.filteredDonations.slice(startIndex, endIndex);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  openApprovalModal(donation: Donation) {
    this.selectedDonation = donation;
    this.approvalComments = '';
    this.showApprovalModal = true;
  }

  closeApprovalModal() {
    this.showApprovalModal = false;
    this.selectedDonation = null;
    this.approvalComments = '';
  }

  openRejectionModal(donation: Donation) {
    this.selectedDonation = donation;
    this.rejectionComments = '';
    this.showRejectionModal = true;
  }

  closeRejectionModal() {
    this.showRejectionModal = false;
    this.selectedDonation = null;
    this.rejectionComments = '';
  }

  confirmApproval() {
    if (!this.selectedDonation) return;

    this.isProcessing = true;
    const decision: DonationDecision = {
      donationId: this.selectedDonation.id,
      decision: 'APPROVED',
      comments: this.approvalComments.trim() || 'Donation approved for library collection.'
    };

    this.donationService.approveDonation(decision).subscribe({
      next: (updatedDonation) => {
        this.notificationService.showSuccess(
          `Donation "${updatedDonation.data.bookTitle}" approved successfully`
        );
        
        // Remove the donation from the current list since it's no longer pending
        this.removeDonationFromList(updatedDonation.data.id);
        
        this.closeApprovalModal();
        this.isProcessing = false;
        this.loadStatistics(); // Refresh stats
      },
      error: (error) => {
        console.error('Error approving donation:', error);
        this.notificationService.showError('Failed to approve donation');
        this.isProcessing = false;
      }
    });
  }

  confirmRejection() {
    if (!this.selectedDonation || !this.rejectionComments.trim()) return;

    this.isProcessing = true;
    const decision: DonationDecision = {
      donationId: this.selectedDonation.id,
      decision: 'REJECTED',
      comments: this.rejectionComments.trim()
    };

    this.donationService.rejectDonation(decision).subscribe({
      next: (updatedDonation) => {
        this.notificationService.showSuccess(
          `Donation "${updatedDonation.data.bookTitle}" rejected`
        );
        
        // Remove the donation from the current list since it's no longer pending
        this.removeDonationFromList(updatedDonation.data.id);
        
        this.closeRejectionModal();
        this.isProcessing = false;
        this.loadStatistics(); // Refresh stats
      },
      error: (error) => {
        console.error('Error rejecting donation:', error);
        this.notificationService.showError('Failed to reject donation');
        this.isProcessing = false;
      }
    });
  }

  // Remove donation from the list after action is taken
  private removeDonationFromList(donationId: string) {
    // Remove from main donations array
    this.donations = this.donations.filter((donation: Donation) => donation.id !== donationId);
    
    // Reapply filters to update the filtered list and pagination
    this.applyFilters();
    
    // Update the pending count
    this.pendingCount = Math.max(0, this.pendingCount - 1);
  }
}