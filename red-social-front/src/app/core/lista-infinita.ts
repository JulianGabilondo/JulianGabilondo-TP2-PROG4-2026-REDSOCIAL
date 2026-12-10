import { HttpErrorResponse } from '@angular/common/http';
import { computed, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { mensajeError } from './http-errors';

// Una página de resultados del back
export interface PaginaDeResultados<T> {
  data: T[];
  total: number;
}

// SPRINT 6: lista con scroll infinito (la misma lógica de la pantalla Publicaciones, para reutilizarla).
// "pedir" recibe cuántos elementos ya se pidieron (offset) y devuelve el siguiente grupo.
// Las páginas usan estas señales en su HTML y llaman a reiniciar(), cargarMas() y quitar().
export class ListaInfinita<T extends { _id: string }> {
  readonly items = signal<T[]>([]);
  readonly total = signal(0); // cuántos elementos hay en total
  readonly pedidas = signal(0); // cuántos ya se le pidieron al back (es el "offset" del próximo pedido)
  readonly cargando = signal(false); // primera carga
  readonly cargandoMas = signal(false); // carga de los siguientes al hacer scroll
  readonly errorMas = signal(false); // falló la carga de los siguientes (se ofrece "Reintentar")
  readonly error = signal(''); // mensaje si falló la PRIMERA carga
  readonly hayMas = computed(() => this.pedidas() < this.total());

  private peticion?: Subscription;

  constructor(private pedir: (offset: number) => Observable<PaginaDeResultados<T>>) {}

  // Vuelve a empezar desde el primer elemento
  reiniciar() {
    this.items.set([]);
    this.total.set(0);
    this.pedidas.set(0);
    this.error.set('');
    this.errorMas.set(false);
    this.cargandoMas.set(false);
    this.cargando.set(true);
    this.pedirLote();
  }

  // Trae los siguientes (lo llama el centinela del final de la lista, o el botón "Reintentar")
  cargarMas() {
    if (this.cargando() || this.cargandoMas() || !this.hayMas()) return;
    this.errorMas.set(false);
    this.cargandoMas.set(true);
    this.pedirLote();
  }

  // Un elemento se eliminó o dejó de pertenecer a la lista: se saca sin volver a cargar todo
  quitar(id: string) {
    this.items.update((lista) => lista.filter((x) => x._id !== id));
    this.total.update((t) => Math.max(0, t - 1));
    this.pedidas.update((n) => Math.max(0, n - 1));
  }

  // Cancela el pedido en curso (se llama al salir de la pantalla)
  destruir() {
    this.peticion?.unsubscribe();
  }

  private pedirLote() {
    this.peticion?.unsubscribe(); // si había un pedido anterior en curso, se cancela

    this.peticion = this.pedir(this.pedidas()).subscribe({
      next: (res) => {
        // Si la lista se corrió mientras tanto, puede llegar algún elemento repetido: se descarta
        const yaCargados = new Set(this.items().map((x) => x._id));
        const nuevos = res.data.filter((x) => !yaCargados.has(x._id));

        this.items.update((lista) => [...lista, ...nuevos]);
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
          this.error.set(mensajeError(err));
        } else {
          this.errorMas.set(true);
        }
      },
    });
  }
}