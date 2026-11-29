import { Directive, ElementRef, OnDestroy, OnInit, inject, input, output } from '@angular/core';

// SPRINT 5: directiva propia 4. Avisa cuando el elemento aparece en pantalla (o está por aparecer al hacer scroll).
// Se usa como "centinela" al final de una lista para cargar más elementos: scroll infinito.
// Uso: <div appScrollInfinito (alcanzado)="cargarMas()"></div>
@Directive({ selector: '[appScrollInfinito]', standalone: true })
export class ScrollInfinitoDirective implements OnInit, OnDestroy {
  // Se emite cuando el centinela llega a la pantalla (una sola vez por cada centinela)
  alcanzado = output<void>();
  // Qué tan antes de llegar al final se avisa, para que las publicaciones nuevas ya estén cuando se llega
  anticipacion = input('300px');

  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private observador?: IntersectionObserver;

  ngOnInit() {
    if (typeof IntersectionObserver === 'undefined') return;

    this.observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          this.observador?.disconnect(); // avisa una sola vez
          this.alcanzado.emit();
        }
      },
      { rootMargin: this.anticipacion() },
    );
    this.observador.observe(this.elemento.nativeElement);
  }

  ngOnDestroy() {
    this.observador?.disconnect();
  }
}