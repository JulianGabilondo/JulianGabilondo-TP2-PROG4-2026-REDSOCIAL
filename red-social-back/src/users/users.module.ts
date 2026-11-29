import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityModule } from '../activity/activity.module';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { User, UserSchema } from './schemas/user.schema';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  // SPRINT 5: ActivityModule, para registrar las visitas a los perfiles
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]), CloudinaryModule, ActivityModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService], // lo usan AuthModule y JwtStrategy
})
export class UsersModule {}