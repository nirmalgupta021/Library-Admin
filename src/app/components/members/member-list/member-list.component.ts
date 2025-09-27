
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MemberService } from '../../../services/member.service';
import { NotificationService } from '../../../services/notification.service';
import { Member } from '../../../models/member.model';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { ConfirmationDialogComponent } from '../../shared/confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-member-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PaginationComponent, ConfirmationDialogComponent],
  templateUrl: './member-list.component.html',
  styleUrls: ['./member-list.component.css']
})
export class MemberListComponent implements OnInit {
  members: Member[] = [];
  filteredMembers: Member[] = []; // Add this for filtered results
  allMembers: Member[] = []; // Store all members for filtering
  isLoading = false;
  activeCount: number = 0;
  inactiveCount: number = 0;

  // Search and Filters
  searchTerm = '';
  selectedStatus = '';
  selectedFilter = '';

  // Pagination
  currentPage = 0;
  totalPages = 0;
  totalMembers = 0;
  pageSize = 10;

  // Statistics
  activeMembers = 0;
  membersWithFines = 0;
  membersWithOverdue = 0;

  // Status change functionality
  showStatusConfirmation = false;
  memberToUpdate: Member | null = null;
  isUpdatingStatus = false;

  constructor(
    private memberService: MemberService,
    private notificationService: NotificationService,
    private router: Router
  ) { }

  ngOnInit() {
    this.loadMembers();
    this.loadStatistics();
  }

  loadMembers() {
    this.isLoading = true;
    this.memberService.getMembers(this.currentPage, this.pageSize, this.buildSearchQuery()).subscribe({
      next: (response) => {
        console.log(response);
        const members: Member[] = response.data || [];

        this.allMembers = members; // Store all members
        this.applyFilters(); // Apply current filters

        this.activeCount = members.filter((m: Member) => m.isActive).length;
        this.inactiveCount = members.length - this.activeCount;

        console.log('Active members:', this.activeCount);
        console.log('Inactive members:', this.inactiveCount);

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading members:', error);
        this.notificationService.showError('Failed to load members');
        this.isLoading = false;
      }
    });
  }

  private buildSearchQuery(): string {
    const filters = [];
    if (this.searchTerm) filters.push(`search=${this.searchTerm}`);
    if (this.selectedStatus) filters.push(`status=${this.selectedStatus}`);
    if (this.selectedFilter) filters.push(`filter=${this.selectedFilter}`);
    return filters.join('&');
  }

  private applyFilters() {
    let filtered = [...this.allMembers];

    // Apply search term filter
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(member => {
        // Check if search term starts with "lib" (case insensitive)
        if (searchLower.startsWith('lib')) {
          // Extract number after "lib" prefix
          const idMatch = searchLower.match(/^lib(\d+)$/);
          if (idMatch) {
            // If it's in format "libXXX", search by ID only
            const searchId = idMatch[1];
            return member.id.toString().includes(searchId);
          }
        }

        // Regular search in name, email, mobile, or plain ID
        return member.name.toLowerCase().includes(searchLower) ||
          member.email.toLowerCase().includes(searchLower) ||
          member.mobileNumber.includes(searchLower) ||
          member.id.toString().includes(searchLower);
      });
    }

    // Apply status filter
    if (this.selectedStatus) {
      if (this.selectedStatus === 'active') {
        filtered = filtered.filter(member => member.isActive);
      } else if (this.selectedStatus === 'inactive') {
        filtered = filtered.filter(member => !member.isActive);
      }
    }

    // Apply member type filter
    if (this.selectedFilter) {
      switch (this.selectedFilter) {
        case 'withFines':
          filtered = filtered.filter(member => member.totalFines > 0);
          break;
        case 'overdue':
          filtered = filtered.filter(member => member.hasOverdueBooks);
          break;
        case 'active':
          filtered = filtered.filter(member => member.currentBorrowedBooks > 0);
          break;
      }
    }

    this.filteredMembers = filtered;
    this.members = this.paginateMembers(filtered);
    this.totalMembers = filtered.length;
    this.totalPages = Math.ceil(filtered.length / this.pageSize);

    // Update statistics based on filtered results
    this.loadStatistics();
  }

  private paginateMembers(members: Member[]): Member[] {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return members.slice(startIndex, endIndex);
  }

  private loadStatistics() {
    // Load basic statistics for the dashboard cards based on filtered results
    this.activeMembers = this.filteredMembers.filter(m => m.isActive).length;
    this.membersWithFines = this.filteredMembers.filter(m => m.totalFines > 0).length;
    this.membersWithOverdue = this.filteredMembers.filter(m => m.hasOverdueBooks).length;
  }

  onSearch() {
    this.currentPage = 0;
    this.applyFilters();
  }

  onStatusChange() {
    this.currentPage = 0;
    this.applyFilters();
  }

  onFilterChange() {
    this.currentPage = 0;
    this.applyFilters();
  }

  clearFilters() {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedFilter = '';
    this.currentPage = 0;
    this.applyFilters();
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.members = this.paginateMembers(this.filteredMembers);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  viewMemberDetails(memberId: string) {
    this.router.navigate(['/admin/members', memberId]);
  }

  toggleMemberStatus(member: Member) {
    this.memberToUpdate = member;
    this.showStatusConfirmation = true;
  }

  getStatusChangeMessage(): string {
    if (!this.memberToUpdate) return '';

    const action = this.memberToUpdate.isActive ? 'deactivate' : 'activate';
    return `Are you sure you want to ${action} member "${this.memberToUpdate.name}"?`;
  }

  confirmStatusChange() {
    if (!this.memberToUpdate) return;

    this.isUpdatingStatus = true;

    this.memberService.updateMemberStatus(this.memberToUpdate.id, !this.memberToUpdate.isActive).subscribe({
      next: (updatedMember) => {
        const action = updatedMember.isActive ? 'activated' : 'deactivated';
        this.notificationService.showSuccess(`Member "${updatedMember.name}" ${action} successfully`);

        // Refresh the page
        this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
          this.router.navigate(['/admin/members']);
        });
      },
      error: (error) => {
        console.error('Error updating member status:', error);
        this.notificationService.showError('Failed to update member status');
        this.isUpdatingStatus = false;
      }
    });
  }

  cancelStatusChange() {
    this.showStatusConfirmation = false;
    this.memberToUpdate = null;
  }

  sendNotification(member: Member) {
    this.notificationService.showSuccess(`Notification sent to ${member.name}`);
  }
}

