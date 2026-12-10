import { Type } from 'class-transformer';
import { IsIn, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';

// SPRINT 2: parámetros del GET /publications (todos opcionales)
export class QueryPublicationsDto {
  // Cantidad de publicaciones por página
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;

  // Cuántas publicaciones saltear (para paginar)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;

  // Ordenamiento: por fecha (default), por cantidad de me gusta,
  // SPRINT 6: por cantidad de veces que se guardó o por cantidad de veces que se compartió
  @IsOptional()
  @IsIn(['fecha', 'meGusta', 'guardados', 'compartidos'], {
    message: 'sort debe ser "fecha", "meGusta", "guardados" o "compartidos"',
  })
  sort: 'fecha' | 'meGusta' | 'guardados' | 'compartidos' = 'fecha';

  // Filtra las publicaciones de un usuario en particular
  @IsOptional()
  @IsMongoId({ message: 'userId no tiene un formato válido' })
  userId?: string;
}