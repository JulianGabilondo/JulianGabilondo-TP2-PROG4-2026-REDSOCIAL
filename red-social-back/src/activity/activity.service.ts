import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Ingreso, IngresoDocument } from './schemas/ingreso.schema';
import { MeGusta, MeGustaDocument } from './schemas/me-gusta.schema';
import { Visita, VisitaDocument } from './schemas/visita.schema';

// SPRINT 5: registra la actividad de los usuarios (ingresos, visitas a perfiles y me gusta con fecha)
// para armar las estadísticas. Si el registro falla, NO se interrumpe la acción del usuario:
// solo se deja un aviso en el log del servidor.
@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(
    @InjectModel(Ingreso.name) private ingresoModel: Model<IngresoDocument>,
    @InjectModel(Visita.name) private visitaModel: Model<VisitaDocument>,
    @InjectModel(MeGusta.name) private meGustaModel: Model<MeGustaDocument>,
  ) {}

  // Un login exitoso
  async registrarIngreso(usuarioId: string): Promise<void> {
    try {
      await this.ingresoModel.create({ usuario: new Types.ObjectId(usuarioId) });
    } catch (error) {
      this.logger.warn(`No se pudo registrar el ingreso: ${(error as Error).message}`);
    }
  }

  // Una visita al perfil de "visitadoId" hecha por "visitanteId".
  // Si alguien mira su propio perfil no cuenta (solo se cuentan los demás usuarios).
  async registrarVisita(visitadoId: string, visitanteId: string): Promise<void> {
    if (visitadoId === visitanteId) return;
    try {
      await this.visitaModel.create({
        visitado: new Types.ObjectId(visitadoId),
        visitante: new Types.ObjectId(visitanteId),
      });
    } catch (error) {
      this.logger.warn(`No se pudo registrar la visita: ${(error as Error).message}`);
    }
  }

  // Un me gusta dado (queda guardado con su fecha). Si ya existía, no se duplica.
  async registrarMeGusta(publicacionId: string, usuarioId: string): Promise<void> {
    const filtro = {
      publicacion: new Types.ObjectId(publicacionId),
      usuario: new Types.ObjectId(usuarioId),
    };
    try {
      await this.meGustaModel.updateOne(filtro, { $setOnInsert: filtro }, { upsert: true });
    } catch (error) {
      this.logger.warn(`No se pudo registrar el me gusta: ${(error as Error).message}`);
    }
  }

  // Un me gusta quitado: se borra su registro
  async quitarMeGusta(publicacionId: string, usuarioId: string): Promise<void> {
    try {
      await this.meGustaModel.deleteOne({
        publicacion: new Types.ObjectId(publicacionId),
        usuario: new Types.ObjectId(usuarioId),
      });
    } catch (error) {
      this.logger.warn(`No se pudo quitar el registro del me gusta: ${(error as Error).message}`);
    }
  }
}