import { Module } from '@nestjs/common';
import { MoviesService } from './movies.service.js';
import { MoviesController } from './movies.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MovieEntity } from './entities/movie.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { GenreEntity } from '../genres/entities/genre.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([
    MovieEntity,
    GenreEntity
  ]), AuthModule],
  providers: [MoviesService],
  controllers: [MoviesController],
  exports: [MoviesService]
})
export class MoviesModule {}