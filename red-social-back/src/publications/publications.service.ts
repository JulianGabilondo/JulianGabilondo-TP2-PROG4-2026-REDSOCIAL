import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { ActivityService } from '../activity/activity.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { UsersService } from '../users/users.service';
import { CreatePublicationDto } from './dto/create-publication.dto';
import { PaginationDto } from './dto/pagination.dto';
import { QueryPublicationsDto } from './dto/query-publications.dto';
import { Compartido, CompartidoDocument } from './schemas/compartido.schema';
import { Publication, PublicationDocument } from './schemas/publication.schema';

@Injectable()
export class PublicationsService {
  constructor(
    @InjectModel(Publication.name) private publicationModel: Model<PublicationDocument>,
    // SPRINT 6: registro de las publicaciones compartidas
    @InjectModel(Compartido.name) private compartidoModel: Model<CompartidoDocument>,
    private cloudinaryService: CloudinaryService,
    // SPRINT 5: para guardar la fecha de cada me gusta
    private activityService: ActivityService,
    // SPRINT 6: para comprobar que el usuario con el que se comparte exista
    private usersService: UsersService,
  ) {}

  // SPRINT 2: alta de publicación relacionada al usuario del token
  async create(dto: CreatePublicationDto, file: Express.Multer.File | undefined, userId: string) {
    // La imagen es opcional: si vino, se sube a Cloudinary y se guarda la URL
    let imagen = '';
    if (file) {
      imagen = await this.cloudinaryService.uploadImage(file, 'red-social/publicaciones');
    }

    const publication = await this.publicationModel.create({
      titulo: dto.titulo,
      mensaje: dto.mensaje,
      imagen,
      usuario: new Types.ObjectId(userId),
    });

    // Devuelve la publicación con los datos básicos del autor
    return publication.populate('usuario', 'nombre apellido nombreUsuario fotoPerfil');
  }

  // SPRINT 2: listado con orden, filtro por usuario y paginación (offset/limit).
  // SPRINT 6: dos ordenamientos nuevos (por cantidad de guardados y por cantidad de veces compartida).
  async findAll({ limit, offset, sort, userId }: QueryPublicationsDto, viewerId: string) {
    const viewer = new Types.ObjectId(viewerId);

    // Solo publicaciones activas (las dadas de baja no se muestran)
    const filtro: Record<string, unknown> = { activo: true };
    if (userId) {
      filtro.usuario = new Types.ObjectId(userId);
    }

    // Las cantidades no existen como campo guardado: se calculan en "contadores" y después se ordena.
    // En empate, desempata la más reciente.
    const ordenes: Record<string, Record<string, 1 | -1>> = {
      fecha: { createdAt: -1 },
      meGusta: { cantidadMeGusta: -1, createdAt: -1 },
      guardados: { cantidadGuardados: -1, createdAt: -1 },
      compartidos: { cantidadCompartidos: -1, createdAt: -1 },
    };

    const [data, total] = await Promise.all([
      this.publicationModel.aggregate([
        { $match: filtro },
        this.contadores(viewer),
        { $sort: ordenes[sort] },
        { $skip: offset },
        { $limit: limit },
        ...this.conAutor(),
      ]),
      this.publicationModel.countDocuments(filtro),
    ]);

    // "total" le sirve al front para saber si quedan más publicaciones por cargar
    return { data, total, limit, offset };
  }

  // SPRINT 3: trae UNA publicación (para la página de detalle), con los mismos datos que el listado
  async findOne(id: string, viewerId: string) {
    const viewer = new Types.ObjectId(viewerId);

    const resultado = await this.publicationModel.aggregate([
      { $match: { _id: new Types.ObjectId(id), activo: true } },
      this.contadores(viewer),
      ...this.conAutor(),
    ]);

    if (resultado.length === 0) {
      throw new NotFoundException('Publicación no encontrada');
    }
    return resultado[0];
  }

  // SPRINT 2: baja lógica. Solo el autor o un administrador.
  async remove(id: string, userId: string, role: string) {
    const publication = await this.findActiveOrFail(id);

    if (publication.usuario.toString() !== userId && role !== 'administrador') {
      // 403 Forbidden: está logueado pero no tiene permiso
      throw new ForbiddenException('Solo podés eliminar tus propias publicaciones');
    }

    publication.activo = false;
    await publication.save();
    return { message: 'Publicación eliminada correctamente' };
  }

  // SPRINT 2: dar "me gusta" (un solo me gusta por usuario y publicación)
  async addLike(id: string, userId: string) {
    const userObjectId = new Types.ObjectId(userId);

    // Operación atómica: solo agrega si el usuario todavía NO está en meGusta
    const updated = await this.publicationModel.findOneAndUpdate(
      { _id: id, activo: true, meGusta: { $ne: userObjectId } },
      { $addToSet: { meGusta: userObjectId } },
      { returnDocument: 'after' },
    );

    if (!updated) {
      await this.findActiveOrFail(id); // si no existe, lanza 404
      throw new ConflictException('Ya le diste me gusta a esta publicación'); // 409
    }

    // SPRINT 5: se guarda la fecha del me gusta (para la estadística "me gusta por día")
    await this.activityService.registrarMeGusta(id, userId);

    return { message: 'Me gusta agregado', cantidadMeGusta: updated.meGusta.length };
  }

  // SPRINT 2: quitar "me gusta", solo si el usuario lo había dado antes
  async removeLike(id: string, userId: string) {
    const userObjectId = new Types.ObjectId(userId);

    const updated = await this.publicationModel.findOneAndUpdate(
      { _id: id, activo: true, meGusta: userObjectId },
      { $pull: { meGusta: userObjectId } },
      { returnDocument: 'after' },
    );

    if (!updated) {
      await this.findActiveOrFail(id); // si no existe, lanza 404
      throw new BadRequestException('No habías dado me gusta a esta publicación'); // 400
    }

    // SPRINT 5: se borra el registro con fecha de ese me gusta
    await this.activityService.quitarMeGusta(id, userId);

    return { message: 'Me gusta quitado', cantidadMeGusta: updated.meGusta.length };
  }

  // SPRINT 6: guardar una publicación en los guardados del usuario del token
  async save(id: string, userId: string) {
    const userObjectId = new Types.ObjectId(userId);

    // Operación atómica: solo agrega si el usuario todavía NO la tenía guardada. Se guarda con la fecha.
    const updated = await this.publicationModel.findOneAndUpdate(
      { _id: id, activo: true, 'guardadoPor.usuario': { $ne: userObjectId } },
      { $push: { guardadoPor: { usuario: userObjectId, fecha: new Date() } } },
      { returnDocument: 'after' },
    );

    if (!updated) {
      await this.findActiveOrFail(id); // si no existe, lanza 404
      throw new ConflictException('Ya tenés guardada esta publicación'); // 409
    }

    return { message: 'Publicación guardada', guardada: true, cantidadGuardados: updated.guardadoPor.length };
  }

  // SPRINT 6: quitar una publicación de los guardados del usuario del token (solo si la tenía guardada)
  async unsave(id: string, userId: string) {
    const userObjectId = new Types.ObjectId(userId);

    const updated = await this.publicationModel.findOneAndUpdate(
      { _id: id, activo: true, 'guardadoPor.usuario': userObjectId },
      { $pull: { guardadoPor: { usuario: userObjectId } } },
      { returnDocument: 'after' },
    );

    if (!updated) {
      await this.findActiveOrFail(id); // si no existe, lanza 404
      throw new BadRequestException('Esta publicación no estaba en tus guardados'); // 400
    }

    return {
      message: 'Publicación quitada de tus guardados',
      guardada: false,
      cantidadGuardados: updated.guardadoPor.length,
    };
  }

  // SPRINT 6: lista de las publicaciones que guardó el usuario del token, las guardadas más recientemente primero
  async findSaved(viewerId: string, { limit, offset }: PaginationDto) {
    const viewer = new Types.ObjectId(viewerId);
    const filtro = { activo: true, 'guardadoPor.usuario': viewer };

    const [data, total] = await Promise.all([
      this.publicationModel.aggregate([
        { $match: filtro },
        this.contadores(viewer),
        // Fecha en que ESTE usuario la guardó, para mostrar primero las guardadas más recientemente
        {
          $addFields: {
            fechaGuardado: {
              $let: {
                vars: {
                  g: {
                    $arrayElemAt: [
                      { $filter: { input: '$guardadoPor', as: 'g', cond: { $eq: ['$$g.usuario', viewer] } } },
                      0,
                    ],
                  },
                },
                in: '$$g.fecha',
              },
            },
          },
        },
        { $sort: { fechaGuardado: -1, _id: -1 } },
        { $skip: offset },
        { $limit: limit },
        ...this.conAutor(),
      ]),
      this.publicationModel.countDocuments(filtro),
    ]);

    return { data, total, limit, offset };
  }

  // SPRINT 6: compartir una publicación con otro usuario. Quien comparte sale del token.
  async share(id: string, deUserId: string, paraUserId: string) {
    if (paraUserId === deUserId) {
      throw new BadRequestException('No podés compartir una publicación con vos mismo'); // 400
    }
    await this.findActiveOrFail(id); // si no existe, lanza 404

    const destinatario = await this.usersService.findById(paraUserId);
    if (!destinatario || destinatario.activo === false) {
      throw new NotFoundException('El usuario con el que querés compartir no existe');
    }

    try {
      await this.compartidoModel.create({
        publicacion: new Types.ObjectId(id),
        de: new Types.ObjectId(deUserId),
        para: new Types.ObjectId(paraUserId),
      });
    } catch (error: any) {
      // Código 11000 = ya se la había compartido a esa persona
      if (error?.code === 11000) {
        throw new ConflictException(`Ya le compartiste esta publicación a @${destinatario.nombreUsuario}`); // 409
      }
      throw error;
    }

    // Cuenta una vez más para el ordenamiento "por cantidad de veces compartida"
    const updated = await this.publicationModel.findOneAndUpdate(
      { _id: id },
      { $inc: { compartidos: 1 } },
      { returnDocument: 'after' },
    );

    return {
      message: `Publicación compartida con @${destinatario.nombreUsuario}`,
      cantidadCompartidos: updated?.compartidos ?? 0,
    };
  }

  // SPRINT 6: publicaciones que compartieron con el usuario del token, junto con los usuarios que las compartieron.
  // Si varias personas le compartieron la misma publicación, aparece una sola vez con todos los que la compartieron.
  async findShared(viewerId: string, { limit, offset }: PaginationDto) {
    const viewer = new Types.ObjectId(viewerId);

    // Se agrupa por publicación (juntando quién la compartió y cuándo) y se dejan solo las publicaciones activas
    const base: PipelineStage[] = [
      { $match: { para: viewer } },
      { $sort: { createdAt: -1 } }, // así "compartidoPor" queda con el que la compartió más recientemente primero
      {
        $group: {
          _id: '$publicacion',
          compartidoPor: { $push: { usuario: '$de', fecha: '$createdAt' } },
          ultima: { $max: '$createdAt' },
        },
      },
      { $lookup: { from: 'publications', localField: '_id', foreignField: '_id', as: 'pub' } },
      { $unwind: '$pub' },
      { $match: { 'pub.activo': true } },
    ];

    const [data, conteo] = await Promise.all([
      this.compartidoModel.aggregate([
        ...base,
        { $sort: { ultima: -1, _id: -1 } }, // las compartidas más recientemente primero
        { $skip: offset },
        { $limit: limit },
        // Trae los datos públicos de quienes la compartieron
        { $lookup: { from: 'users', localField: 'compartidoPor.usuario', foreignField: '_id', as: 'quienes' } },
        {
          $replaceRoot: {
            newRoot: {
              $mergeObjects: [
                '$pub',
                {
                  compartidoPor: {
                    $map: {
                      input: '$compartidoPor',
                      as: 'c',
                      in: {
                        fecha: '$$c.fecha',
                        usuario: {
                          $let: {
                            vars: {
                              u: {
                                $arrayElemAt: [
                                  { $filter: { input: '$quienes', as: 'q', cond: { $eq: ['$$q._id', '$$c.usuario'] } } },
                                  0,
                                ],
                              },
                            },
                            in: {
                              _id: '$$u._id',
                              nombre: '$$u.nombre',
                              apellido: '$$u.apellido',
                              nombreUsuario: '$$u.nombreUsuario',
                              fotoPerfil: '$$u.fotoPerfil',
                            },
                          },
                        },
                      },
                    },
                  },
                },
              ],
            },
          },
        },
        this.contadores(viewer),
        ...this.conAutor(),
      ]),
      this.compartidoModel.aggregate([...base, { $count: 'total' }]),
    ]);

    return { data, total: conteo[0]?.total ?? 0, limit, offset };
  }

  // SPRINT 6: agrega a cada publicación sus cantidades (me gusta, guardados, compartidos) y si el usuario
  // que mira la tiene guardada. Va ANTES de ordenar, porque los ordenamientos usan estas cantidades.
  private contadores(viewer: Types.ObjectId): PipelineStage {
    return {
      $addFields: {
        cantidadMeGusta: { $size: { $ifNull: ['$meGusta', []] } },
        cantidadGuardados: { $size: { $ifNull: ['$guardadoPor', []] } },
        cantidadCompartidos: { $ifNull: ['$compartidos', 0] },
        guardada: { $in: [viewer, { $ifNull: ['$guardadoPor.usuario', []] }] },
      },
    };
  }

  // Trae al autor con sus datos públicos (nunca el password) y saca de la respuesta los datos internos:
  // la lista de quiénes guardaron la publicación no se le muestra a nadie.
  private conAutor(): PipelineStage[] {
    return [
      { $lookup: { from: 'users', localField: 'usuario', foreignField: '_id', as: 'usuario' } },
      { $unwind: '$usuario' },
      {
        $addFields: {
          usuario: {
            _id: '$usuario._id',
            nombre: '$usuario.nombre',
            apellido: '$usuario.apellido',
            nombreUsuario: '$usuario.nombreUsuario',
            fotoPerfil: '$usuario.fotoPerfil',
          },
        },
      },
      { $project: { guardadoPor: 0, fechaGuardado: 0, compartidos: 0 } },
    ];
  }

  // Busca una publicación activa o lanza 404
  private async findActiveOrFail(id: string): Promise<PublicationDocument> {
    const publication = await this.publicationModel.findOne({ _id: id, activo: true });
    if (!publication) {
      throw new NotFoundException('Publicación no encontrada');
    }
    return publication;
  }
}