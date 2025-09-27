import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Donation, DonationDecision } from '../models/donation.model';
import { ApiResponse } from '../models/admin.model';
import { Book, BookFormData } from '../models/book.model';

@Injectable({
  providedIn: 'root'
})
export class DonationService {
  private readonly API_URL = 'http://localhost:8080/api/donations';

  constructor(private http: HttpClient) {}

  getDonations(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.API_URL}`);
  }

  getPendingDonations(): Observable<Donation[]> {
    return this.http.get<Donation[]>(`${this.API_URL}/PENDING`);
  }

  getDonationById(id: string): Observable<Donation> {
    return this.http.get<Donation>(`${this.API_URL}/${id}`);
  }

  approveDonation(donationDecision: DonationDecision ): Observable<ApiResponse<Donation>> {
    return this.http.put<ApiResponse<Donation>>(
      `${this.API_URL}/${donationDecision.donationId}/review?status=${donationDecision.decision}&comment=${encodeURIComponent(donationDecision.comments)}`,null);
  }

  rejectDonation(donationDecision: DonationDecision): Observable<ApiResponse<Donation>> {
    return this.http.put<ApiResponse<Donation>>(
      `${this.API_URL}/${donationDecision.donationId}/review?status=${donationDecision.decision}&comment=${encodeURIComponent(donationDecision.comments)}`, null
    );
  }

  searchDonations(searchTerm: string): Observable<Donation[]> {
    const params = new HttpParams().set('search', searchTerm);
    return this.http.get<Donation[]>(`${this.API_URL}/search`, { params });
  }

  getPendingDonationsCount(): Observable<ApiResponse<number>> {
    return this.http.get<ApiResponse<number>>(`${this.API_URL}/pending-count`);
  }
}

// import { Injectable } from '@angular/core';
// import { HttpClient, HttpParams } from '@angular/common/http';
// import { Observable } from 'rxjs';
// import { Donation, DonationDecision } from '../models/donation.model';
// import { ApiResponse } from '../models/admin.model';
// import { Book, BookFormData } from '../models/book.model';

// @Injectable({
//   providedIn: 'root'
// })
// export class DonationService {
//   private readonly API_URL = 'http://localhost:8080/api/donations';

//   constructor(private http: HttpClient) {}

//   getDonations(): Observable<ApiResponse<any>> {
//     return this.http.get<ApiResponse<any>>(`${this.API_URL}`);
//   }

//   getPendingDonations(): Observable<Donation[]> {
//     return this.http.get<Donation[]>(`${this.API_URL}/PENDING`);
//   }

//   getDonationById(id: string): Observable<Donation> {
//     return this.http.get<Donation>(`${this.API_URL}/${id}`);
//   }

//   approveDonation(donationDecision: DonationDecision): Observable<ApiResponse<Donation>> {
//     return this.http.put<ApiResponse<Donation>>(
//       `${this.API_URL}/${donationDecision.donationId}/review?status=${donationDecision.decision}`,null
//       // {status:donationDecision.decision.toString(), reviewedBY:"ADMIN", adminComments: donationDecision.comments }
//     );
//   }

//   rejectDonation(donationDecision: DonationDecision): Observable<ApiResponse<Donation>> {
//     return this.http.put<ApiResponse<Donation>>(
//       `${this.API_URL}/${donationDecision.donationId}/review?status=${donationDecision.decision}`, null
//     );
//   }

//   // New delete method
//   deleteDonation(donationId: string): Observable<any> {
//     return this.http.delete(`${this.API_URL}/${donationId}`);
//   }

//   searchDonations(searchTerm: string): Observable<Donation[]> {
//     const params = new HttpParams().set('search', searchTerm);
//     return this.http.get<Donation[]>(`${this.API_URL}/search`, { params });
//   }

//   getPendingDonationsCount(): Observable<ApiResponse<number>> {
//     return this.http.get<ApiResponse<number>>(`${this.API_URL}/pending-count`);
//   }
// }