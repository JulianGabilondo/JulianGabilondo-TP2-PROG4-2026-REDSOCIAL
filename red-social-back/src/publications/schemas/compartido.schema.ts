import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, HydratedDocument, Types } from 'mongoose';

export type CompartidoDocument = HydratedDocument<Compartido>;

// SPRINT 6: una publicación que un usuario le compartió a otro. La fecha queda en createdAt.
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Compartido {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Publication', required: true })
  publicacion: Types.ObjectId;

  // Usuario que comparte
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  de: Types.ObjectId;

  // Usuario con el que se comparte
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  para: Types.ObjectId;
}

export const CompartidoSchema = SchemaFactory.createForClass(Compartido);
// Un usuario no puede compartir dos veces la misma publicación con la misma persona
CompartidoSchema.index({ publicacion: 1, de: 1, para: 1 }, { unique: true });
// Para listar rápido lo que se compartió con un usuario
CompartidoSchema.index({ para: 1, createdAt: -1 });