import { IsMongoId } from 'class-validator';

// SPRINT 6: body de POST /publications/:id/share. El usuario que comparte sale del token.
export class SharePublicationDto {
  // Usuario con el que se comparte la publicación
  @IsMongoId({ message: 'El usuario elegido no es válido' })
  usuarioId: string;
}