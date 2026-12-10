import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario } from './auth.service';
import { AutorPublicacion } from './publications.service';

// SPRINT 4: usuario tal como lo ve el administrador en el dashboard
export interface UsuarioAdmin extends Usuario {
  activo: boolean; // false = deshabilitado (baja lógica)
  createdAt: string;
}

interface RespuestaUsuario {
  message: string;
  user: UsuarioAdmin;
}

// SPRINT 4: administración de usuarios (solo administradores)
@Injectable({ providedIn: 'root' })
export class UsersService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/users`;

  // GET /users
  listar(): Observable<UsuarioAdmin[]> {
    return this.http.get<UsuarioAdmin[]>(this.api);
  }

  // SPRINT 6: GET /users/search?q= (buscar usuarios para compartir una publicación; cualquier usuario logueado)
  buscar(texto: string): Observable<AutorPublicacion[]> {
    const q = texto.trim();
    const params = q ? new HttpParams().set('q', q) : new HttpParams();
    return this.http.get<AutorPublicacion[]>(`${this.api}/search`, { params });
  }

  // SPRINT 5: GET /users/:id (perfil de otro usuario; al abrirlo, el back registra la visita)
  obtenerPerfil(id: string): Observable<UsuarioAdmin> {
    return this.http.get<UsuarioAdmin>(`${this.api}/${id}`);
  }

  // POST /users (FormData porque incluye la foto de perfil)
  crear(datos: FormData): Observable<RespuestaUsuario> {
    return this.http.post<RespuestaUsuario>(this.api, datos);
  }

  // DELETE /users/:id (baja lógica)
  deshabilitar(id: string): Observable<RespuestaUsuario> {
    return this.http.delete<RespuestaUsuario>(`${this.api}/${id}`);
  }

  // POST /users/:id/enable (alta lógica)
  habilitar(id: string): Observable<RespuestaUsuario> {
    return this.http.post<RespuestaUsuario>(`${this.api}/${id}/enable`, {});
  }
}