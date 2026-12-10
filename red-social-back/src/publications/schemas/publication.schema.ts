import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PublicationDocument = HydratedDocument<Publication>;

// SPRINT 6: un usuario que guardó la publicación, con la fecha en que la guardó
@Schema({ _id: false })
export class Guardado {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  usuario: Types.ObjectId;

  @Prop({ default: Date.now })
  fecha: Date;
}

export const GuardadoSchema = SchemaFactory.createForClass(Guardado);

// SPRINT 2: esquema de publicación
@Schema({ timestamps: true }) // agrega createdAt (fecha de publicación) y updatedAt
export class Publication {
  @Prop({ required: true, trim: true })
  titulo: string;

  @Prop({ required: true, trim: true })
  mensaje: string;

  // URL de la imagen en Cloudinary (vacía si no tiene)
  @Prop({ default: '' })
  imagen: string;

  // Autor de la publicación
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  usuario: Types.ObjectId;

  // Ids de los usuarios que dieron "me gusta" (un usuario no puede repetirse)
  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  meGusta: Types.ObjectId[];

  // SPRINT 6: usuarios que guardaron la publicación, cada uno con la fecha en que la guardó
  @Prop({ type: [GuardadoSchema], default: [] })
  guardadoPor: Guardado[];

  // SPRINT 6: cuántas veces se compartió la publicación (suma 1 cada vez que se comparte con alguien)
  @Prop({ default: 0 })
  compartidos: number;

  // Baja lógica: false = eliminada (no se borra de la base, solo se oculta)
  @Prop({ default: true })
  activo: boolean;
}

export const PublicationSchema = SchemaFactory.createForClass(Publication);
// SPRINT 6: para encontrar rápido las publicaciones que guardó un usuario
PublicationSchema.index({ 'guardadoPor.usuario': 1 });