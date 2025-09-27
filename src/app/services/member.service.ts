import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Member, MemberDetails } from '../models/member.model';
import { ApiResponse } from '../models/admin.model';

@Injectable({
  providedIn: 'root'
})
export class MemberService {
  private readonly API_URL = 'http://localhost:8080/api/members';
  private readonly Api_book='http://localhost:8080/api/borrowed-books'

  constructor(private http: HttpClient) {}

  getMembers(page: number = 0, size: number = 10, search?: string): Observable<ApiResponse<any>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    
    return this.http.get<ApiResponse<any>>(`${this.API_URL}`, );
  }


  getMemberById(id: string): Observable<ApiResponse<MemberDetails>> {
    return this.http.get<ApiResponse<MemberDetails>>(`${this.API_URL}/${id}`);
  }

  getBorrwedBookByMemmberId(id:string):  Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.Api_book}/member/${id}`);
  }
  

  searchMembers(searchTerm: string): Observable<ApiResponse<Member[]>> {
    const params = new HttpParams().set('search', searchTerm
    );

    return this.http.get<ApiResponse<Member[]>>(`${this.API_URL}/search`, { params });
  }

  updateMemberStatus(id: string, isActive: boolean): Observable<Member> {
    console.log(isActive)
    return this.http.put<Member>(`${this.API_URL}/${id}/status?isActive=${isActive}`, null);
  }



  
  getMembersWithFines(): Observable<Member[]> {
    return this.http.get<Member[]>(`${this.API_URL}/with-fines`);
  }

  getMembersWithOverdueBooks(): Observable<Member[]> {
    return this.http.get<Member[]>(`${this.API_URL}/overdue-books`);
  }
}