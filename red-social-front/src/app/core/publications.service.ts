import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// SPRINT 2: autor de una publicación (datos públicos)
export interface AutorPublicacion {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  fotoPerfil: string;
}

// SPRINT 2: forma de una publicación que devuelve el back
export interface Publicacion {
  _id: string;
  titulo: string;
  mensaje: string;
  imagen: string;
  usuario: AutorPublicacion;
  meGusta: string[]; // ids de los usuarios que dieron me gusta
  cantidadMeGusta: number;
  // SPRINT 6: cuántas veces se guardó, cuántas se compartió, y si la guardó quien mira
  cantidadGuardados: number;
  cantidadCompartidos: number;
  guardada: boolean;
  createdAt: string;
}

// SPRINT 6: una publicación que otros usuarios compartieron con quien mira, con quién la compartió
export interface PublicacionCompartida extends Publicacion {
  compartidoPor: { usuario: AutorPublicacion; fecha: string }[];
}

export interface ListaPublicaciones {
  data: Publicacion[];
  total: number;
  limit: number;
  offset: number;
}

export interface ListaCompartidas {
  data: PublicacionCompartida[];
  total: number;
  limit: number;
  offset: number;
}

// SPRINT 6: se suman los ordenamientos "guardados" y "compartidos"
export type Orden = 'fecha' | 'meGusta' | 'guardados' | 'compartidos';

@Injectable({ providedIn: 'root' })
export class PublicationsService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/publications`;

  // GET /publications con orden, paginación y filtro opcional por usuario
  listar(opciones: { limit: number; offset: number; sort: Orden; userId?: string }): Observable<ListaPublicaciones> {
    let params = new HttpParams()
      .set('limit', opciones.limit)
      .set('offset', opciones.offset)
      .set('sort', opciones.sort);
    if (opciones.userId) {
      params = params.set('userId', opciones.userId);
    }
    return this.http.get<ListaPublicaciones>(this.api, { params });
  }

  // SPRINT 3: GET /publications/:id (una sola publicación, para la página de detalle)
  obtener(id: string): Observable<Publicacion> {
    return this.http.get<Publicacion>(`${this.api}/${id}`);
  }

  // POST /publications (FormData porque puede incluir una imagen)
  crear(datos: FormData): Observable<unknown> {
    return this.http.post(this.api, datos);
  }

  // DELETE /publications/:id (baja lógica)
  eliminar(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.api}/${id}`);
  }

  // POST /publications/:id/likes
  darMeGusta(id: string): Observable<{ message: string; cantidadMeGusta: number }> {
    return this.http.post<{ message: string; cantidadMeGusta: number }>(`${this.api}/${id}/likes`, {});
  }

  // DELETE /publications/:id/likes
  quitarMeGusta(id: string): Observable<{ message: string; cantidadMeGusta: number }> {
    return this.http.delete<{ message: string; cantidadMeGusta: number }>(`${this.api}/${id}/likes`);
  }

  // SPRINT 6: POST /publications/:id/save (guardar en mis guardados)
  guardar(id: string): Observable<{ message: string; guardada: boolean; cantidadGuardados: number }> {
    return this.http.post<{ message: string; guardada: boolean; cantidadGuardados: number }>(`${this.api}/${id}/save`, {});
  }

  // SPRINT 6: POST /publications/:id/unsave (quitar de mis guardados)
  quitarGuardado(id: string): Observable<{ message: string; guardada: boolean; cantidadGuardados: number }> {
    return this.http.post<{ message: string; guardada: boolean; cantidadGuardados: number }>(`${this.api}/${id}/unsave`, {});
  }

  // SPRINT 6: POST /publications/:id/share (compartir con otro usuario; quien comparte sale del token)
  compartir(id: string, usuarioId: string): Observable<{ message: string; cantidadCompartidos: number }> {
    return this.http.post<{ message: string; cantidadCompartidos: number }>(`${this.api}/${id}/share`, { usuarioId });
  }

  // SPRINT 6: GET /publications/saved (mis publicaciones guardadas)
  listarGuardadas(opciones: { limit: number; offset: number }): Observable<ListaPublicaciones> {
    const params = new HttpParams().set('limit', opciones.limit).set('offset', opciones.offset);
    return this.http.get<ListaPublicaciones>(`${this.api}/saved`, { params });
  }

  // SPRINT 6: GET /publications/shared (las que compartieron conmigo, con quién las compartió)
  listarCompartidas(opciones: { limit: number; offset: number }): Observable<ListaCompartidas> {
    const params = new HttpParams().set('limit', opciones.limit).set('offset', opciones.offset);
    return this.http.get<ListaCompartidas>(`${this.api}/shared`, { params });
  }
}