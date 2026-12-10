import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtUser } from '../auth/jwt.strategy';
import { IdParamDto } from '../common/dto/id-param.dto';
import { imageUploadOptions } from '../common/image-upload.options';
import { CreatePublicationDto } from './dto/create-publication.dto';
import { PaginationDto } from './dto/pagination.dto';
import { QueryPublicationsDto } from './dto/query-publications.dto';
import { SharePublicationDto } from './dto/share-publication.dto';
import { PublicationsService } from './publications.service';

// SPRINT 2: todas las rutas de publicaciones exigen estar logueado (401 si no hay token válido)
@Controller('publications')
@UseGuards(JwtAuthGuard)
export class PublicationsController {
  constructor(private publicationsService: PublicationsService) {}

  // POST /api/publications  (multipart/form-data, imagen opcional en el campo "imagen")
  @Post()
  @HttpCode(HttpStatus.CREATED) // 201
  @UseInterceptors(FileInterceptor('imagen', imageUploadOptions))
  create(
    @Body() dto: CreatePublicationDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: { user: JwtUser },
  ) {
    return this.publicationsService.create(dto, file, req.user.userId);
  }

  // GET /api/publications?sort=fecha|meGusta|guardados|compartidos&limit=10&offset=0&userId=<id>
  @Get()
  @HttpCode(HttpStatus.OK)
  findAll(@Query() query: QueryPublicationsDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.findAll(query, req.user.userId);
  }

  // SPRINT 6: GET /api/publications/saved?limit=5&offset=0  (mis publicaciones guardadas)
  // IMPORTANTE: "saved" y "shared" van ANTES de ":id", si no se interpretarían como un id.
  @Get('saved')
  @HttpCode(HttpStatus.OK)
  findSaved(@Query() query: PaginationDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.findSaved(req.user.userId, query);
  }

  // SPRINT 6: GET /api/publications/shared?limit=5&offset=0  (las que compartieron conmigo)
  @Get('shared')
  @HttpCode(HttpStatus.OK)
  findShared(@Query() query: PaginationDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.findShared(req.user.userId, query);
  }

  // SPRINT 3: GET /api/publications/:id  (una sola publicación)
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  findOne(@Param() { id }: IdParamDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.findOne(id, req.user.userId);
  }

  // DELETE /api/publications/:id  (baja lógica, solo el autor o un administrador)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param() { id }: IdParamDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.remove(id, req.user.userId, req.user.role);
  }

  // POST /api/publications/:id/likes  (dar me gusta)
  @Post(':id/likes')
  @HttpCode(HttpStatus.CREATED) // 201
  addLike(@Param() { id }: IdParamDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.addLike(id, req.user.userId);
  }

  // DELETE /api/publications/:id/likes  (quitar me gusta)
  @Delete(':id/likes')
  @HttpCode(HttpStatus.OK)
  removeLike(@Param() { id }: IdParamDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.removeLike(id, req.user.userId);
  }

  // SPRINT 6: POST /api/publications/:id/save  (guardar en mis guardados, usando el token)
  @Post(':id/save')
  @HttpCode(HttpStatus.CREATED) // 201
  save(@Param() { id }: IdParamDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.save(id, req.user.userId);
  }

  // SPRINT 6: POST /api/publications/:id/unsave  (quitar de mis guardados, usando el token)
  @Post(':id/unsave')
  @HttpCode(HttpStatus.OK)
  unsave(@Param() { id }: IdParamDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.unsave(id, req.user.userId);
  }

  // SPRINT 6: POST /api/publications/:id/share  body: { "usuarioId": "<id del usuario>" }
  // Quien comparte sale del token; el usuario con quien se comparte viene en el body.
  @Post(':id/share')
  @HttpCode(HttpStatus.CREATED) // 201
  share(@Param() { id }: IdParamDto, @Body() dto: SharePublicationDto, @Req() req: { user: JwtUser }) {
    return this.publicationsService.share(id, req.user.userId, dto.usuarioId);
  }
}