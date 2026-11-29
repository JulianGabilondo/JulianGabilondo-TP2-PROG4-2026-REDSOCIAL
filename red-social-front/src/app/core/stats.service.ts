import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PublicacionesPorUsuario {
  usuarioId: string;
  nombreUsuario: string;
  nombre: string;
  apellido: string;
  cantidad: number;
}

// SPRINT 5: ingresos (login) de un usuario
export interface IngresosPorUsuario {
  usuarioId: string;
  nombreUsuario: string;
  nombre: string;
  apellido: string;
  cantidad: number;
}

// SPRINT 5: una cantidad en un día (fecha "YYYY-MM-DD")
export interface CantidadPorDia {
  fecha: string;
  cantidad: number;
}

export type ComentariosPorDia = CantidadPorDia;

export interface ComentariosPorPublicacion {
  publicacionId: string;
  titulo: string;
  cantidad: number;
}

// SPRINT 4: estadísticas para los gráficos (solo administradores). Las fechas son "YYYY-MM-DD".
@Injectable({ providedIn: 'root' })
export class StatsService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/stats`;

  publicacionesPorUsuario(desde: string, hasta: string): Observable<{ data: PublicacionesPorUsuario[] }> {
    return this.http.get<{ data: PublicacionesPorUsuario[] }>(`${this.api}/publications-by-user`, {
      params: this.rango(desde, hasta),
    });
  }

  comentariosPorDia(desde: string, hasta: string): Observable<{ total: number; data: CantidadPorDia[] }> {
    return this.http.get<{ total: number; data: CantidadPorDia[] }>(`${this.api}/comments-by-day`, {
      params: this.rango(desde, hasta),
    });
  }

  comentariosPorPublicacion(desde: string, hasta: string): Observable<{ data: ComentariosPorPublicacion[] }> {
    return this.http.get<{ data: ComentariosPorPublicacion[] }>(`${this.api}/comments-by-publication`, {
      params: this.rango(desde, hasta),
    });
  }

  // SPRINT 5: cantidad de ingresos (login) por usuario
  ingresosPorUsuario(desde: string, hasta: string): Observable<{ total: number; data: IngresosPorUsuario[] }> {
    return this.http.get<{ total: number; data: IngresosPorUsuario[] }>(`${this.api}/logins-by-user`, {
      params: this.rango(desde, hasta),
    });
  }

  // SPRINT 5: visitas a MI perfil de otros usuarios, día por día
  visitasAMiPerfil(desde: string, hasta: string): Observable<{ total: number; data: CantidadPorDia[] }> {
    return this.http.get<{ total: number; data: CantidadPorDia[] }>(`${this.api}/profile-visits`, {
      params: this.rango(desde, hasta),
    });
  }

  // SPRINT 5: cantidad de me gusta otorgados por día
  meGustaPorDia(desde: string, hasta: string): Observable<{ total: number; data: CantidadPorDia[] }> {
    return this.http.get<{ total: number; data: CantidadPorDia[] }>(`${this.api}/likes-by-day`, {
      params: this.rango(desde, hasta),
    });
  }

  private rango(desde: string, hasta: string): HttpParams {
    return new HttpParams().set('from', desde).set('to', hasta);
  }
}