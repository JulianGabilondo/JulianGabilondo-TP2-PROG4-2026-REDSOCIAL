import { IsOptional, IsString, MaxLength } from 'class-validator';

// SPRINT 6: texto para buscar usuarios (por nombre, apellido o nombre de usuario)
export class SearchUsersDto {
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'La búsqueda no puede superar los 50 caracteres' })
  q?: string;
}