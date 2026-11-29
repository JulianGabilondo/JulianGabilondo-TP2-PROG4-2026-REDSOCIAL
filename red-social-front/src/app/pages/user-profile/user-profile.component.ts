import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/http-errors';
import { Publicacion, PublicationsService } from '../../core/publications.service';
import { UsersService, UsuarioAdmin } from '../../core/users.service';
import { EdadPipe } from '../../shared/pipes/edad.pipe';
import { TiempoRelativoPipe } from '../../shared/pipes/tiempo-relativo.pipe';
import { PublicationCardComponent } from '../../shared/publication-card/publication-card.component';

// SPRINT 5: perfil de OTRO usuario. Se llega haciendo click en su nombre o en su foto.
// Muestra sus datos y sus últimas 3 publicaciones. Las publicaciones usan el mismo componente de siempre,
// así que un administrador conserva acá el botón para darlas de baja.
@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [DatePipe, RouterLink, PublicationCardComponent, EdadPipe, TiempoRelativoPipe],
  templateUrl: './user-profile.component.html',
})
export class UserProfileComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private usuarios = inject(UsersService);
  private publicaciones = inject(PublicationsService);
  private auth = inject(AuthService);

  usuario = signal<UsuarioAdmin | null>(null);
  cargando = signal(true);
  noEncontrado = signal(false);
  error = signal('');

  ultimas = signal<Publicacion[]>([]);
  cargandoPublicaciones = signal(false);
  errorPublicaciones = signal('');

  private id = '';

  constructor() {
    // Se vuelve a cargar cada vez que cambia el :id de la URL (por ejemplo, al ir de un perfil a otro)
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => this.abrir(params.get('id') ?? ''));
  }

  private abrir(id: string) {
    this.id = id;

    // Si es el perfil del propio usuario, se usa la pantalla "Mi perfil" (que permite editarlo)
    if (id === this.auth.usuario()?._id) {
      this.router.navigate(['/perfil'], { replaceUrl: true });
      return;
    }

    this.usuario.set(null);
    this.noEncontrado.set(false);
    this.error.set('');
    this.ultimas.set([]);
    this.cargando.set(true);

    this.usuarios.obtenerPerfil(id).subscribe({
      next: (usuario) => {
        if (id !== this.id) return; // ya se abrió otro perfil
        this.usuario.set(usuario);
        this.cargando.set(false);
        this.cargarPublicaciones();
      },
      error: (err: HttpErrorResponse) => {
        if (id !== this.id) return;
        this.cargando.set(false);
        // 404 = no existe (o está deshabilitado); 400 = el id de la URL no es válido
        if (err.status === 404 || err.status === 400) {
          this.noEncontrado.set(true);
        } else {
          this.error.set(mensajeError(err));
        }
      },
    });
  }

  // Últimas 3 publicaciones del usuario
  cargarPublicaciones() {
    const id = this.id;
    this.cargandoPublicaciones.set(true);
    this.errorPublicaciones.set('');

    this.publicaciones.listar({ limit: 3, offset: 0, sort: 'fecha', userId: id }).subscribe({
      next: (res) => {
        if (id !== this.id) return;
        this.ultimas.set(res.data);
        this.cargandoPublicaciones.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (id !== this.id) return;
        this.cargandoPublicaciones.set(false);
        this.errorPublicaciones.set(mensajeError(err));
      },
    });
  }
}