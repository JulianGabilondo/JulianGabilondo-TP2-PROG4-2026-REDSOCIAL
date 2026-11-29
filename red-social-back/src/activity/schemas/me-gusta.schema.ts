import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, HydratedDocument, Types } from 'mongoose';

export type MeGustaDocument = HydratedDocument<MeGusta>;

// SPRINT 5: registro con fecha de cada "me gusta" otorgado. Las publicaciones guardan quién dio me gusta
// pero no cuándo, y para la estadística "me gusta por día" hace falta la fecha.
// Si el usuario quita su me gusta, este registro se borra.
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class MeGusta {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Publication', required: true })
  publicacion: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  usuario: Types.ObjectId;
}

export const MeGustaSchema = SchemaFactory.createForClass(MeGusta);
// Un usuario solo puede tener un me gusta por publicación
MeGustaSchema.index({ publicacion: 1, usuario: 1 }, { unique: true });
MeGustaSchema.index({ createdAt: -1 });