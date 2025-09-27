import { Routes } from '@angular/router';
import { LoginComponent } from './components/auth/login/login.component';
import { AdminDashboardComponent } from './components/dashboard/admin-dashboard/admin-dashboard.component';
import { BookListComponent } from './components/books/book-list/book-list.component';
import { AddBookComponent } from './components/books/add-book/add-book.component';
import { EditBookComponent } from './components/books/edit-book/edit-book.component';
import { BookBorrowersComponent } from './components/books/book-borrowers/book-borrowers.component';
import { MemberListComponent } from './components/members/member-list/member-list.component';
import { MemberDetailsComponent } from './components/members/member-details/member-details.component';
import { DonationRequestsComponent } from './components/donations/donation-requests/donation-requests.component';
import { DonationHistoryComponent } from './components/donations/donation-history/donation-history.component';
import { ComplaintDashboardComponent } from './components/complaints/complaint-dashboard/complaint-dashboard.component';
import { ComplaintDetailsComponent } from './components/complaints/complaint-details/complaint-details.component';
import { AnalyticsDashboardComponent } from './components/reports/analytics-dashboard/analytics-dashboard.component';
import { AdminProfileComponent } from './components/profile/admin-profile/admin-profile.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'books', component: BookListComponent },
      { path: 'books/add', component: AddBookComponent },
      { path: 'books/edit/:id', component: EditBookComponent },
      { path: 'books/borrowers/:id', component: BookBorrowersComponent },
      { path: 'members', component: MemberListComponent },
      { path: 'members/:id', component: MemberDetailsComponent },
      { path: 'donations', component: DonationRequestsComponent },
      { path: 'donations/history', component: DonationHistoryComponent },
      { path: 'complaints', component: ComplaintDashboardComponent },
      { path: 'complaints/:id', component: ComplaintDetailsComponent },
      { path: 'reports', component: AnalyticsDashboardComponent },
      { path: 'profile', component: AdminProfileComponent }
    ]
  },
  { path: '**', redirectTo: '/login' }
];
