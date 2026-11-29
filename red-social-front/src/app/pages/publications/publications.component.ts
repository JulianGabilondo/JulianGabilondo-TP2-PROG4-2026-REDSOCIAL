import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { mensajeError } from '../../core/http-errors';
import { Orden, Publicacion, PublicationsService } from '../../core/publications.service';
import { LimiteCaracteresDirective } from '../../shared/directives/limite-caracteres.directive';
import { ScrollInfinitoDirective } from '../../shared/directives/scroll-infinito.directive';
import { ModalComponent, ModalDatos } from '../../shared/modal/modal.component';
import { PublicationCardComponent } from '../../shared/publication-card/publication-card.component';

// SPRINT 2: listado de publicaciones con orden y alta de publicaciones.
// SPRINT 5: la paginación con botones se reemplaza por scroll infinito: al llegar al final de la lista
// se cargan solas las publicaciones siguientes, sin apretar ningún botón.
@Component({
  selector: 'app-publications',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    PublicationCardComponent,
    ModalComponent,
    LimiteCaracteresDirective,
    ScrollInfinitoDirective,
  ],
  templateUrl: './publications.component.html',
})
export class PublicationsComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private servicio = inject(PublicationsService);

  // ---------- Formulario de nueva publicación ----------
  form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    mensaje: ['', [Validators.required, Validators.maxLength(1000), Validators.pattern(/\S/)]],
  });
  archivo = signal<File | null>(null);
  vistaPrevia = signal<string | null>(null);
  errorArchivo = signal('');
  publicando = signal(false);
  inputArchivo = viewChild<ElementRef<HTMLInputElement>>('inputArchivo');

  // ---------- Listado con scroll infinito ----------
  readonly lote = 5; // cuántas publicaciones se piden cada vez
  publicaciones = signal<Publicacion[]>([]);
  total = signal(0); // cuántas publicaciones hay en total
  pedidas = signal(0); // cuántas ya se le pidieron al back (es el "offset" del próximo pedido)
  orden = signal<Orden>('fecha'); // por fecha por defecto
  cargando = signal(false); // primera carga
  cargandoMas = signal(false); // carga de las siguientes al hacer scroll
  errorMas = signal(false); // falló la carga de las siguientes (se ofrece "Reintentar")
  hayMas = computed(() => this.pedidas() < this.total());

  modal = signal<ModalDatos | null>(null);

  private peticion?: Subscription;

  get f() {
    return this.form.controls;
  }

  ngOnInit() {
    this.reiniciar();
  }

  ngOnDestroy() {
    this.peticion?.unsubscribe();
  }

  // Vuelve a empezar la lista desde la primera publicación (al abrir la pantalla, cambiar el orden o publicar)
  reiniciar() {
    this.publicaciones.set([]);
    this.total.set(0);
    this.pedidas.set(0);
    this.errorMas.set(false);
    this.cargandoMas.set(false);
    this.cargando.set(true);
    this.pedirLote();
  }

  // Lo llama el centinela del final de la lista cuando aparece en pantalla (o el botón "Reintentar")
  cargarMas() {
    if (this.cargando() || this.cargandoMas() || !this.hayMas()) return;
    this.errorMas.set(false);
    this.cargandoMas.set(true);
    this.pedirLote();
  }

  // Pide el siguiente grupo de publicaciones y lo agrega al final, sin sacar las que ya estaban
  private pedirLote() {
    this.peticion?.unsubscribe(); // si había un pedido anterior en curso, se cancela

    this.peticion = this.servicio
      .listar({ limit: this.lote, offset: this.pedidas(), sort: this.orden() })
      .subscribe({
        next: (res) => {
          // Si alguien publicó mientras tanto, la lista se corre y puede llegar alguna repetida: se descarta
          const yaCargadas = new Set(this.publicaciones().map((p) => p._id));
          const nuevas = res.data.filter((p) => !yaCargadas.has(p._id));

          this.publicaciones.update((lista) => [...lista, ...nuevas]);
          this.pedidas.update((n) => n + res.data.length);
          // Si el back no devolvió nada aunque faltaban, se da la lista por terminada (evita pedir para siempre)
          this.total.set(res.data.length === 0 ? this.pedidas() : res.total);
          this.cargando.set(false);
          this.cargandoMas.set(false);
        },
        error: (err: HttpErrorResponse) => {
          const eraLaPrimera = this.cargando();
          this.cargando.set(false);
          this.cargandoMas.set(false);
          if (eraLaPrimera) {
            this.modal.set({ titulo: 'No pudimos cargar las publicaciones', mensaje: mensajeError(err), tipo: 'error' });
          } else {
            this.errorMas.set(true);
          }
        },
      });
  }

  cambiarOrden(event: Event) {
    this.orden.set((event.target as HTMLSelectElement).value as Orden);
    this.reiniciar(); // al cambiar el orden se vuelve a empezar desde arriba
  }

  // Una publicación se eliminó: se saca de la lista sin volver a cargar todo
  quitar(id: string) {
    this.publicaciones.update((lista) => lista.filter((p) => p._id !== id));
    this.total.update((t) => Math.max(0, t - 1));
    this.pedidas.update((n) => Math.max(0, n - 1));
  }

  // ---------- Alta de publicación ----------
  onArchivo(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.errorArchivo.set('');
    this.archivo.set(null);
    this.vistaPrevia.set(null);
    if (!file) return;

    // Mismas reglas que el back: imagen jpg/png/gif/webp de hasta 5 MB
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) {
      this.errorArchivo.set('El archivo debe ser una imagen (jpg, png, gif o webp)');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.errorArchivo.set('La imagen no puede superar los 5 MB');
      input.value = '';
      return;
    }

    this.archivo.set(file);
    this.vistaPrevia.set(URL.createObjectURL(file));
  }

  publicar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // FormData porque la imagen viaja como archivo (el campo se llama "imagen", igual que en el back)
    const { titulo, mensaje } = this.form.getRawValue();
    const datos = new FormData();
    datos.append('titulo', titulo);
    datos.append('mensaje', mensaje);
    const archivo = this.archivo();
    if (archivo) {
      datos.append('imagen', archivo);
    }

    this.publicando.set(true);
    this.servicio.crear(datos).subscribe({
      next: () => {
        this.publicando.set(false);
        this.limpiarFormulario();
        // La nueva publicación es la más reciente: se vuelve a empezar la lista, ordenada por fecha
        this.orden.set('fecha');
        this.reiniciar();
        this.modal.set({ titulo: '¡Publicado!', mensaje: 'Tu publicación se creó correctamente.', tipo: 'exito' });
      },
      error: (err: HttpErrorResponse) => {
        this.publicando.set(false);
        this.modal.set({ titulo: 'No pudimos publicar', mensaje: mensajeError(err), tipo: 'error' });
      },
    });
  }

  private limpiarFormulario() {
    this.form.reset();
    this.archivo.set(null);
    this.vistaPrevia.set(null);
    this.errorArchivo.set('');
    const input = this.inputArchivo();
    if (input) {
      input.nativeElement.value = ''; // vacía el campo file
    }
  }
}