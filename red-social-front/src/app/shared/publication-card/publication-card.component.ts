import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/http-errors';
import { AutorPublicacion, Publicacion, PublicationsService } from '../../core/publications.service';
import { ModalComponent, ModalDatos } from '../modal/modal.component';
import { ShareDialogComponent } from '../share-dialog/share-dialog.component';

// Cada publicación es un componente (lo pide el enunciado).
// Maneja por sí mismo el me gusta, guardar, compartir y la eliminación; al eliminar avisa al padre con "eliminada".
@Component({
  selector: 'app-publication-card',
  standalone: true,
  imports: [DatePipe, RouterLink, ModalComponent, ShareDialogComponent],
  templateUrl: './publication-card.component.html',
})
export class PublicationCardComponent {
  private auth = inject(AuthService);
  private servicio = inject(PublicationsService);

  publicacion = input.required<Publicacion>();
  // SPRINT 3: true en la página de la publicación (se muestra en grande y sin el enlace a comentarios)
  grande = input(false);
  eliminada = output<void>();
  // SPRINT 6: avisa al padre cuando se guarda (true) o se quita de guardados (false)
  guardadaCambio = output<boolean>();

  cantidad = linkedSignal(() => this.publicacion().cantidadMeGusta);
  leGusta = linkedSignal(() =>
    this.publicacion().meGusta.includes(this.auth.usuario()?._id ?? ''),
  );
  // SPRINT 6: si quien mira la tiene guardada y cuántas veces se guardó y se compartió
  guardada = linkedSignal(() => this.publicacion().guardada ?? false);
  cantidadGuardados = linkedSignal(() => this.publicacion().cantidadGuardados ?? 0);
  cantidadCompartidos = linkedSignal(() => this.publicacion().cantidadCompartidos ?? 0);

  esMia = computed(() => this.publicacion().usuario._id === this.auth.usuario()?._id);
  // SPRINT 5: al hacer click en la foto o el nombre del autor se abre su perfil
  // (si el autor soy yo, se abre "Mi perfil")
  enlaceAutor = computed(() => (this.esMia() ? ['/perfil'] : ['/perfil', this.publicacion().usuario._id]));
  // SPRINT 4: el administrador puede dar de baja cualquier publicación
  esAdmin = computed(() => this.auth.usuario()?.perfil === 'administrador');
  puedeEliminar = computed(() => this.esMia() || this.esAdmin());

  procesando = signal(false);
  modal = signal<ModalDatos | null>(null);
  // SPRINT 6: true mientras está abierta la ventana para elegir con quién compartir
  compartiendo = signal(false);

  // Da o quita el me gusta según el estado actual
  alternarMeGusta() {
    if (this.procesando()) return;
    this.procesando.set(true);

    const id = this.publicacion()._id;
    const dandoMeGusta = !this.leGusta();
    const peticion = dandoMeGusta ? this.servicio.darMeGusta(id) : this.servicio.quitarMeGusta(id);

    peticion.subscribe({
      next: (res) => {
        this.cantidad.set(res.cantidadMeGusta);
        this.leGusta.set(dandoMeGusta);
        this.procesando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.procesando.set(false);
        this.modal.set({ titulo: 'No se pudo completar la acción', mensaje: mensajeError(err), tipo: 'error' });
      },
    });
  }

  // SPRINT 6: guarda la publicación o la quita de guardados según el estado actual
  alternarGuardado() {
    if (this.procesando()) return;
    this.procesando.set(true);

    const id = this.publicacion()._id;
    const guardando = !this.guardada();
    const peticion = guardando ? this.servicio.guardar(id) : this.servicio.quitarGuardado(id);

    peticion.subscribe({
      next: (res) => {
        this.cantidadGuardados.set(res.cantidadGuardados);
        this.guardada.set(guardando);
        this.procesando.set(false);
        this.guardadaCambio.emit(guardando);
      },
      error: (err: HttpErrorResponse) => {
        this.procesando.set(false);
        this.modal.set({ titulo: 'No se pudo completar la acción', mensaje: mensajeError(err), tipo: 'error' });
      },
    });
  }

  // SPRINT 6: abre y cierra la ventana para elegir con quién compartir
  abrirCompartir() {
    this.compartiendo.set(true);
  }

  cerrarCompartir() {
    this.compartiendo.set(false);
  }

  // SPRINT 6: se compartió con éxito: se actualiza el contador y se avisa con quién se compartió
  alCompartir(resultado: { usuario: AutorPublicacion; cantidadCompartidos: number }) {
    this.compartiendo.set(false);
    this.cantidadCompartidos.set(resultado.cantidadCompartidos);
    const { usuario } = resultado;
    this.modal.set({
      titulo: 'Publicación compartida',
      mensaje: `Se la compartiste a ${usuario.nombre} ${usuario.apellido} (@${usuario.nombreUsuario}).`,
      tipo: 'exito',
    });
  }

  // Abre el modal de confirmación (en lugar de confirm() o alert())
  pedirConfirmacion() {
    // SPRINT 4: si la publicación es de otro usuario, quien la elimina es un administrador
    const deOtroUsuario = !this.esMia();
    this.modal.set({
      titulo: 'Eliminar publicación',
      mensaje: deOtroUsuario
        ? `Vas a eliminar, como administrador, la publicación de @${this.publicacion().usuario.nombreUsuario}. La publicación y sus comentarios dejarán de estar disponibles.`
        : '¿Seguro que querés eliminar esta publicación? Esta acción no se puede deshacer.',
      tipo: 'info',
      confirmar: true,
    });
  }

  confirmarEliminacion() {
    this.modal.set(null);
    this.procesando.set(true);

    this.servicio.eliminar(this.publicacion()._id).subscribe({
      next: () => {
        this.procesando.set(false);
        this.eliminada.emit(); // el padre vuelve a cargar el listado
      },
      error: (err: HttpErrorResponse) => {
        this.procesando.set(false);
        this.modal.set({ titulo: 'No se pudo eliminar', mensaje: mensajeError(err), tipo: 'error' });
      },
    });
  }
}