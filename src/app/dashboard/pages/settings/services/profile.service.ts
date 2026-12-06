import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';
import { ProfileResponse, UpdateProfilePayload, UserProfile } from '../models/profile.model';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.baseAPIURL}/profile`;

  getProfile(): Observable<UserProfile> {
    return this.http.get<ProfileResponse>(this.apiUrl).pipe(map((res) => res.data.user));
  }

  updateProfile(payload: UpdateProfilePayload): Observable<unknown> {
    if (!payload.avatar) {
      return this.http.put(this.apiUrl, payload);
    }

    const formData = new FormData();
    formData.append('_method', 'PUT');
    formData.append('first_name', payload.first_name);
    formData.append('last_name', payload.last_name);
    formData.append('email', payload.email);
    formData.append('phone', payload.phone);
    formData.append('branch_name', payload.branch_name ?? '');
    formData.append('governorate', payload.governorate ?? '');
    formData.append('city', payload.city ?? '');
    formData.append('postal_code', payload.postal_code ?? '');
    formData.append('avatar', payload.avatar, payload.avatar.name);

    return this.http.post(this.apiUrl, formData);
  }
}
