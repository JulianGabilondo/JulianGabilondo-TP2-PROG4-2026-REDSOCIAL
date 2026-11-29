import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityService } from './activity.service';
import { Ingreso, IngresoSchema } from './schemas/ingreso.schema';
import { MeGusta, MeGustaSchema } from './schemas/me-gusta.schema';
import { Visita, VisitaSchema } from './schemas/visita.schema';

// SPRINT 5: registro de actividad para las estadísticas.
// Exporta MongooseModule para que StatsService pueda consultar estas colecciones.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Ingreso.name, schema: IngresoSchema },
      { name: Visita.name, schema: VisitaSchema },
      { name: MeGusta.name, schema: MeGustaSchema },
    ]),
  ],
  providers: [ActivityService],
  exports: [ActivityService, MongooseModule],
})
export class ActivityModule {}