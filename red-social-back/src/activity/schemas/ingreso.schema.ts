import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, HydratedDocument, Types } from 'mongoose';

export type IngresoDocument = HydratedDocument<Ingreso>;

// SPRINT 5: un ingreso (login exitoso) de un usuario. La fecha queda en createdAt.
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Ingreso {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  usuario: Types.ObjectId;
}

export const IngresoSchema = SchemaFactory.createForClass(Ingreso);