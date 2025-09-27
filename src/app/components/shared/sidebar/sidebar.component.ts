
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { DonationService } from '../../../services/donation.service';
import { ComplaintService } from '../../../services/complaint.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
  isBookMenuOpen = false;
  isDonationMenuOpen = false;
  // Removed isComplaintMenuOpen since no dropdown needed
  pendingDonationsCount = 0;
  pendingComplaintsCount = 0;

  // Route tracking for exact matching
  currentRoute: string = '';

  constructor(
    private donationService: DonationService,
    private complaintService: ComplaintService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadPendingCounts();

    // Track route changes for exact matching
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.currentRoute = event.url;
      });

    // Set initial route
    this.currentRoute = this.router.url;
  }

  toggleBookMenu() {
    this.isBookMenuOpen = !this.isBookMenuOpen;
  }

  toggleDonationMenu() {
    this.isDonationMenuOpen = !this.isDonationMenuOpen;
  }

  // Removed toggleComplaintMenu() since no dropdown needed

  private loadPendingCounts() {
    this.donationService.getPendingDonationsCount().subscribe({
      next: (count) => this.pendingDonationsCount = count.data,
      error: () => this.pendingDonationsCount = 0
    });

    this.complaintService.getPendingComplaints().subscribe({
      next: (complaints) => this.pendingComplaintsCount = complaints.data.length,
      error: () => this.pendingComplaintsCount = 0
    });
  }

  // Book Management - Exact route checking methods
  isOnBooksListPage(): boolean {
    return this.currentRoute === '/admin/books';
  }

  isOnAddBookPage(): boolean {
    return this.currentRoute === '/admin/books/add';
  }

  // Donations - Only 2 submenu items (Pending Requests & History)
  isOnPendingDonationsPage(): boolean {
    return this.currentRoute === '/admin/donations';
  }

  isOnDonationHistoryPage(): boolean {
    return this.currentRoute === '/admin/donations/history';
  }

  // Removed complaint route checking methods since no dropdown needed
}


