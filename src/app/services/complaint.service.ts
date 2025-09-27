import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiResponse, ComplaintUpdate } from '../models/complaint.model';

@Injectable({
  providedIn: 'root'
})
export class ComplaintService {
  private readonly API_URL = 'http://localhost:8080/api/complaints';
  
  // ✅ ADDED: Real-time search subject for instant search
  private searchSubject = new BehaviorSubject<string>('');
  public searchTerm$ = this.searchSubject.asObservable().pipe(
    debounceTime(300),
    distinctUntilChanged()
  );

  constructor(private http: HttpClient) {}

  // ✅ ADDED: Update search term for real-time search
  updateSearchTerm(term: string): void {
    this.searchSubject.next(term);
  }

  getComplaints(page: number, size: number, filters?: { [key: string]: any }): Observable<ApiResponse<any>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (filters) {
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params = params.set(key, filters[key]);
        }
      });
    }

    return this.http.get<ApiResponse<any>>(this.API_URL, { params });
  }

  updateComplaintStatusWithParams(update: ComplaintUpdate): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.API_URL}/${update.complaintId}/status?status=${update.status}`, null);
  }
  getComplaintsByStatus(status: string, page: number = 0, size: number = 10): Observable<ApiResponse<any>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<ApiResponse<any>>(`${this.API_URL}/status/${status}`, { params });
  }

  getComplaintsByMember(memberId: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API_URL}/member/${memberId}`);
  }

  getComplaintById(id: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API_URL}/${id}`);
  }

  fileComplaint(complaintRequest: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}`, complaintRequest);
  }

  addResponse(id: string, responseText: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.API_URL}/${id}/responses`, {
      responseText
    });
  }

  getComplaintResponses(id: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API_URL}/${id}/responses`);
  }

  getPendingComplaints(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API_URL}/status/IN_PROGRESS`);
  }

  searchComplaints(searchTerm: string): Observable<ApiResponse<any[]>> {
    const params = new HttpParams().set('search', searchTerm);
    return this.http.get<ApiResponse<any[]>>(`${this.API_URL}/search`, { params });
  }

  getComplaintCategories(): Observable<string[]> {
    return this.http.get<string[]>(`${this.API_URL}/categories`);
  }

  // ✅ ADDED: Get dashboard statistics
  getDashboardStats(): Observable<any> {
    return this.http.get<any>(`${this.API_URL}/dashboard/stats`);
  }
}
