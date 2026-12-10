import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ListaInfinita } from '../../core/lista-infinita';
import { Publicacion, PublicationsService } from '../../core/publications.service';
import { ScrollInfinitoDirective } from '../../shared/directives/scroll-infinito.directive';
import { PublicationCardComponent } from '../../shared/publication-card/publication-card.component';

// SPRINT 6: pantalla "Guardados": las publicaciones que guardó el usuario, con scroll infinito.
// Se puede interactuar con ellas igual que en Publicaciones (me gusta, comentar, compartir, quitar de guardados).
@Component({
  selector: 'app-guardados',
  standalone: true,
  imports: [RouterLink, PublicationCardComponent, ScrollInfinitoDirective],
  templateUrl: './guardados.component.html',
})
export class GuardadosComponent implements OnInit, OnDestroy {
  private servicio = inject(PublicationsService);

  readonly lote = 5; // cuántas publicaciones se piden cada vez
  lista = new ListaInfinita<Publicacion>((offset) =>
    this.servicio.listarGuardadas({ limit: this.lote, offset }),
  );

  ngOnInit() {
    this.lista.reiniciar();
  }

  ngOnDestroy() {
    this.lista.destruir();
  }

  // Si se quita de guardados desde esta pantalla, la publicación desaparece de la lista
  alCambiarGuardado(publicacion: Publicacion, guardada: boolean) {
    if (!guardada) {
      this.lista.quitar(publicacion._id);
    }
  }
}