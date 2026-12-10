import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityModule } from '../activity/activity.module';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { UsersModule } from '../users/users.module';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';
import { PublicationsController } from './publications.controller';
import { PublicationsService } from './publications.service';
import { Comentario, ComentarioSchema } from './schemas/comentario.schema';
import { Compartido, CompartidoSchema } from './schemas/compartido.schema';
import { Publication, PublicationSchema } from './schemas/publication.schema';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Publication.name, schema: PublicationSchema },
      { name: Comentario.name, schema: ComentarioSchema },
      // SPRINT 6: publicaciones compartidas entre usuarios
      { name: Compartido.name, schema: CompartidoSchema },
    ]),
    CloudinaryModule,
    // SPRINT 5: registro de actividad (me gusta con fecha) y modelos para las estadísticas
    ActivityModule,
    // SPRINT 6: para comprobar que el usuario con el que se comparte exista
    UsersModule,
  ],
  // SPRINT 4: se agrega el controller de estadísticas
  controllers: [PublicationsController, CommentsController, StatsController],
  providers: [PublicationsService, CommentsService, StatsService],
})
export class PublicationsModule {}