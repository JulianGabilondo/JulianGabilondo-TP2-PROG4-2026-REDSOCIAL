import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { mensajeError } from '../../core/http-errors';
import { AutorPublicacion, PublicationsService } from '../../core/publications.service';
import { UsersService } from '../../core/users.service';
import { RecortarPipe } from '../pipes/recortar.pipe';

// SPRINT 6: ventana para elegir con qué usuario se comparte una publicación.
// Muestra los usuarios y permite buscarlos por nombre, apellido o nombre de usuario.
// Al confirmar, comparte la publicación y avisa al padre con "compartida"; con "cerrar" se cancela.
@Component({
  selector: 'app-share-dialog',
  standalone: true,
  imports: [RecortarPipe],
  templateUrl: './share-dialog.component.html',
  // Con la tecla Escape se cierra la ventana
  host: { '(document:keydown.escape)': 'cerrar.emit()' },
})
export class ShareDialogComponent implements OnInit {
  private usuariosServicio = inject(UsersService);
  private publicaciones = inject(PublicationsService);

  publicacionId = input.required<string>();
  titulo = input('');
  cerrar = output<void>();
  compartida = output<{ usuario: AutorPublicacion; cantidadCompartidos: number }>();

  usuarios = signal<AutorPublicacion[]>([]);
  buscando = signal(false);
  errorBusqueda = signal('');
  elegido = signal<AutorPublicacion | null>(null);
  enviando = signal(false);
  errorEnvio = signal('');

  private buscador = viewChild<ElementRef<HTMLInputElement>>('buscador');

  private tecleo$ = new Subject<string>(); // lo que se va escribiendo
  private pedido$ = new Subject<string>(); // lo que realmente se busca

  constructor() {
    // Se espera a que deje de escribir un momento antes de buscar (para no pedir en cada letra)
    this.tecleo$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((texto) => this.pedido$.next(texto));

    // switchMap cancela la búsqueda anterior si se escribe algo nuevo
    this.pedido$
      .pipe(
        tap(() => {
          this.buscando.set(true);
          this.errorBusqueda.set('');
        }),
        switchMap((texto) =>
          this.usuariosServicio.buscar(texto).pipe(
            catchError((err: HttpErrorResponse) => {
              this.errorBusqueda.set(mensajeError(err));
              return of([] as AutorPublicacion[]);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        this.usuarios.set(lista);
        this.buscando.set(false);
      });

    // Al abrirse, el cursor queda listo en el buscador
    afterNextRender(() => this.buscador()?.nativeElement.focus());
  }

  // Al abrirse se muestran los primeros usuarios, sin esperar a que se escriba
  ngOnInit() {
    this.pedido$.next('');
  }

  escribir(event: Event) {
    this.tecleo$.next((event.target as HTMLInputElement).value);
  }

  elegir(usuario: AutorPublicacion) {
    this.elegido.set(usuario);
    this.errorEnvio.set('');
  }

  compartir() {
    const usuario = this.elegido();
    if (!usuario || this.enviando()) return;

    this.enviando.set(true);
    this.errorEnvio.set('');
    this.publicaciones.compartir(this.publicacionId(), usuario._id).subscribe({
      next: (res) => {
        this.enviando.set(false);
        this.compartida.emit({ usuario, cantidadCompartidos: res.cantidadCompartidos });
      },
      error: (err: HttpErrorResponse) => {
        // La ventana queda abierta para poder elegir a otra persona (ej: "Ya le compartiste esta publicación a @x")
        this.enviando.set(false);
        this.errorEnvio.set(mensajeError(err));
      },
    });
  }
}