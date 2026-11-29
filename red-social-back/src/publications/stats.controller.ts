import { Controller, Get, HttpCode, HttpStatus, Query, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtUser } from '../auth/jwt.strategy';
import { QueryStatsDto } from './dto/query-stats.dto';
import { StatsService } from './stats.service';

// SPRINT 4: estadísticas para los gráficos. Todas las rutas exigen un token de administrador
// (401 si no hay token válido, 403 si el usuario no es administrador).
@Controller('stats')
@UseGuards(JwtAuthGuard, AdminGuard)
export class StatsController {
  constructor(private statsService: StatsService) {}

  // GET /api/stats/publications-by-user?from=2026-11-01&to=2026-11-15
  @Get('publications-by-user')
  @HttpCode(HttpStatus.OK)
  publicacionesPorUsuario(@Query() query: QueryStatsDto) {
    return this.statsService.publicacionesPorUsuario(query);
  }

  // GET /api/stats/comments-by-day?from=2026-11-01&to=2026-11-15
  @Get('comments-by-day')
  @HttpCode(HttpStatus.OK)
  comentariosPorDia(@Query() query: QueryStatsDto) {
    return this.statsService.comentariosPorDia(query);
  }

  // GET /api/stats/comments-by-publication?from=2026-11-01&to=2026-11-15
  @Get('comments-by-publication')
  @HttpCode(HttpStatus.OK)
  comentariosPorPublicacion(@Query() query: QueryStatsDto) {
    return this.statsService.comentariosPorPublicacion(query);
  }

  // SPRINT 5: GET /api/stats/logins-by-user?from=2026-11-01&to=2026-11-15
  @Get('logins-by-user')
  @HttpCode(HttpStatus.OK)
  ingresosPorUsuario(@Query() query: QueryStatsDto) {
    return this.statsService.ingresosPorUsuario(query);
  }

  // SPRINT 5: GET /api/stats/profile-visits?from=2026-11-01&to=2026-11-15
  // Visitas al perfil del administrador que consulta (solo de otros usuarios)
  @Get('profile-visits')
  @HttpCode(HttpStatus.OK)
  visitasAMiPerfil(@Query() query: QueryStatsDto, @Req() req: { user: JwtUser }) {
    return this.statsService.visitasAMiPerfil(query, req.user.userId);
  }

  // SPRINT 5: GET /api/stats/likes-by-day?from=2026-11-01&to=2026-11-15
  @Get('likes-by-day')
  @HttpCode(HttpStatus.OK)
  meGustaPorDia(@Query() query: QueryStatsDto) {
    return this.statsService.meGustaPorDia(query);
  }
}