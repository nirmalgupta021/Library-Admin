




import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BookService } from '../../../services/book.service';
import { NotificationService } from '../../../services/notification.service';
import { Book } from '../../../models/book.model';
import { BOOK_CATEGORIES } from '../../../utils/constants';
import { ConfirmationDialogComponent } from '../../shared/confirmation-dialog/confirmation-dialog.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, PaginationComponent, ConfirmationDialogComponent],
  templateUrl: './book-list.component.html',
  styleUrls: ['./book-list.component.css']
})
export class BookListComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  allBooks: Book[] = [];
  filteredBooks: Book[] = [];
  bookCategories = BOOK_CATEGORIES;
  isLoading = false;
  
  // Search and Filters
  searchTerm = '';
  selectedCategory = '';
  selectedStatus = '';
  
  // Pagination
  currentPage = 0;
  totalPages = 0;
  totalBooks = 0;
  pageSize = 10;

  // Delete functionality
  showDeleteConfirmation = false;
  bookToDelete: Book | null = null;
  isDeleting = false;

  private searchSubject = new Subject<string>();
  private subscription: Subscription = new Subscription();

  constructor(
    private bookService: BookService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadInitialData();
    this.setupSearch();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private loadInitialData(): void {
    this.isLoading = true;
    const booksSubscription = this.bookService.getBooks().subscribe({
      next: (response) => {
        if (response && response.data) {
          this.allBooks = response.data;
          this.filteredBooks = [...this.allBooks];
          this.books = [...this.allBooks];
          this.totalBooks = this.allBooks.length;
          this.updatePagination();
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading books:', error);
        this.notificationService.showError('Failed to load books');
        this.isLoading = false;
      }
    });
    this.subscription.add(booksSubscription);
  }

  private setupSearch(): void {
    const searchSubscription = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.performSearch();
    });
    this.subscription.add(searchSubscription);
  }

  // Called when user types in search box
  onSearch(): void {
    this.searchSubject.next(this.searchTerm);
  }

  private performSearch(): void {
    this.currentPage = 0;
    this.applyFilters();
  }

  private applyFilters(): void {
    let filteredBooks = [...this.allBooks];

    // Apply search filter
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase().trim();
      filteredBooks = filteredBooks.filter(book => 
        book.title.toLowerCase().includes(searchLower) ||
        book.author.toLowerCase().includes(searchLower) ||
        book.id.toLowerCase().includes(searchLower)
      );
    }

    // Apply category filter
    if (this.selectedCategory) {
      filteredBooks = filteredBooks.filter(book => 
        book.category === this.selectedCategory
      );
    }

    // Apply status filter
    if (this.selectedStatus) {
      filteredBooks = filteredBooks.filter(book => {
        switch (this.selectedStatus) {
          case 'available':
            return book.availableCopies > 0;
          case 'borrowed':
            return book.availableCopies === 0 && book.totalCopies > 0;
          case 'unavailable':
            return !book.active || book.totalCopies === 0;
          default:
            return true;
        }
      });
    }

    this.filteredBooks = filteredBooks;
    this.totalBooks = this.filteredBooks.length;
    this.updatePagination();
    this.updateDisplayedBooks();
  }

  private updatePagination(): void {
    this.totalPages = Math.ceil(this.totalBooks / this.pageSize);
    if (this.currentPage >= this.totalPages) {
      this.currentPage = Math.max(0, this.totalPages - 1);
    }
  }

  private updateDisplayedBooks(): void {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.books = this.filteredBooks.slice(startIndex, endIndex);
  }

  onCategoryChange(): void {
    this.currentPage = 0;
    this.applyFilters();
  }

  onStatusChange(): void {
    this.currentPage = 0;
    this.applyFilters();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedCategory = '';
    this.selectedStatus = '';
    this.currentPage = 0;
    this.applyFilters();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updateDisplayedBooks();
  }

  getBookStatusText(book: Book): string {
  if (!book.active || book.totalCopies === 0) return 'Unavailable';  // ✅ Keep as book.active
  if (book.availableCopies > 0) return 'Available';
  return 'All Borrowed';
}

  viewBorrowers(bookId: string): void {
    this.router.navigate(['/admin/books/borrowers', bookId]);
  }

  editBook(bookId: string): void {
    this.router.navigate(['/admin/books/edit', bookId]);
  }

  deleteBook(book: Book): void {
    this.bookToDelete = book;
    this.showDeleteConfirmation = true;
  }

  // Add this property with other component properties
isTogglingStatus = false;

// Add this method
toggleBookStatus(book: Book): void {
  this.bookService.toggleBookStatus(book.id).subscribe({
    next:(response) => {
      this.isTogglingStatus = false;
      const statusText = book.active ? 'deactivated' : 'activated';
      this.notificationService.showSuccess(`Book "${book.title}" ${statusText} successfully`);
      this.loadInitialData(); // Refresh the book list
    },
    error: (error) => {
      console.error('Error toggling book status:', error);
      this.isTogglingStatus = false;
      this.notificationService.showError('Failed to update book status');
    }
  });
}

  confirmDelete(): void {
    if (!this.bookToDelete) return;
    
    this.isDeleting = true;
    
    this.bookService.deleteBook(this.bookToDelete.id).subscribe({
      next: () => {
        this.notificationService.showSuccess(`Book "${this.bookToDelete?.title}" deleted successfully`);
        this.showDeleteConfirmation = false;
        this.bookToDelete = null;
        this.isDeleting = false;
        this.loadInitialData(); // Reload the list
      },
      error: (error) => {
        console.error('Error deleting book:', error);
        this.notificationService.showError('Failed to delete book');
        this.isDeleting = false;
      }
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirmation = false;
    this.bookToDelete = null;
  }
}


