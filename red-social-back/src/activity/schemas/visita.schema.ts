import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, HydratedDocument, Types } from 'mongoose';

export type VisitaDocument = HydratedDocument<Visita>;

// SPRINT 5: una visita al perfil de un usuario por parte de OTRO usuario. La fecha queda en createdAt.
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Visita {
  // Dueño del perfil que fue visitado
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  visitado: Types.ObjectId;

  // Usuario que miró el perfil
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  visitante: Types.ObjectId;
}

export const VisitaSchema = SchemaFactory.createForClass(Visita);
// Para contar rápido las visitas de un perfil en un lapso de tiempo
VisitaSchema.index({ visitado: 1, createdAt: -1 });