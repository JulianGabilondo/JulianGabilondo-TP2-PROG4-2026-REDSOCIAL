import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ListaInfinita } from '../../core/lista-infinita';
import { AutorPublicacion, PublicacionCompartida, PublicationsService } from '../../core/publications.service';
import { ScrollInfinitoDirective } from '../../shared/directives/scroll-infinito.directive';
import { TiempoRelativoPipe } from '../../shared/pipes/tiempo-relativo.pipe';
import { PublicationCardComponent } from '../../shared/publication-card/publication-card.component';

// SPRINT 6: pantalla "Compartidos": las publicaciones que otros usuarios compartieron con vos,
// indicando quién (o quiénes) te las compartió. Usa scroll infinito.
@Component({
  selector: 'app-compartidos',
  standalone: true,
  imports: [RouterLink, PublicationCardComponent, ScrollInfinitoDirective, TiempoRelativoPipe],
  templateUrl: './compartidos.component.html',
})
export class CompartidosComponent implements OnInit, OnDestroy {
  private servicio = inject(PublicationsService);

  readonly lote = 5; // cuántas publicaciones se piden cada vez
  lista = new ListaInfinita<PublicacionCompartida>((offset) =>
    this.servicio.listarCompartidas({ limit: this.lote, offset }),
  );

  ngOnInit() {
    this.lista.reiniciar();
  }

  ngOnDestroy() {
    this.lista.destruir();
  }

  // Al hacer click en quien compartió se abre su perfil
  enlaceDe(usuario: AutorPublicacion): string[] {
    return ['/perfil', usuario._id];
  }
}