import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DonationService } from '../../../services/donation.service';
import { Donation } from '../../../models/donation.model';

@Component({
  selector: 'app-donation-history',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './donation-history.component.html',
  styleUrls: ['./donation-history.component.css']
})
export class DonationHistoryComponent implements OnInit {
  donations: Donation[] = [];
  filteredDonations: Donation[] = [];
  searchTerm = '';
  filterStatus = '';
  startDate = '';
  endDate = '';

  // Grouped donations
  pendingDonations: Donation[] = [];
  acceptedDonations: Donation[] = [];
  rejectedDonations: Donation[] = [];

  constructor(private donationService: DonationService) {}

  ngOnInit() {
    this.loadHistory();
  }

  loadHistory() {
    this.donationService.getDonations().subscribe(response => {
      this.donations = response.data || [];
      this.applyFilters();
      this.groupDonations();
    });
  }

  applyFilters() {
    let filtered = [...this.donations];

    // Apply search filter
    if (this.searchTerm.trim()) {
      const search = this.searchTerm.toLowerCase();
      filtered = filtered.filter(donation => 
        donation.memberName.toLowerCase().includes(search) ||
        donation.bookTitle.toLowerCase().includes(search) ||
        donation.author.toLowerCase().includes(search) ||
        donation.id.toLowerCase().includes(search)
      );
    }

    // Apply status filter
    if (this.filterStatus) {
      filtered = filtered.filter(donation => donation.status === this.filterStatus);
    }

    // Apply date range filter
    if (this.startDate || this.endDate) {
      filtered = filtered.filter(donation => this.checkDateRange(donation.reviewDate));
    }

    this.filteredDonations = filtered;
    this.groupDonations();
  }

  private checkDateRange(date: Date | undefined): boolean {
    if (!date) return true;
    const donationDate = new Date(date);
    const start = this.startDate ? new Date(this.startDate) : null;
    const end = this.endDate ? new Date(this.endDate) : null;
    
    if (start && donationDate < start) return false;
    if (end && donationDate > end) return false;
    return true;
  }

  private groupDonations() {
    this.pendingDonations = this.filteredDonations.filter(d => d.status === 'Pending' || d.status === 'PENDING');
    this.acceptedDonations = this.filteredDonations.filter(d => d.status === 'Approved' || d.status === 'APPROVED');
    this.rejectedDonations = this.filteredDonations.filter(d => d.status === 'Rejected' || d.status === 'REJECTED');
  }

  onSearch() {
    this.applyFilters();
  }

  clearFilters() {
    this.searchTerm = '';
    this.filterStatus = '';
    this.startDate = '';
    this.endDate = '';
    this.applyFilters();
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-IN');
  }

  getStatusBadgeClass(status: string): string {
    switch (status?.toUpperCase()) {
      case 'APPROVED':
        return 'bg-success';
      case 'PENDING':
        return 'bg-warning';
      case 'REJECTED':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  }
}