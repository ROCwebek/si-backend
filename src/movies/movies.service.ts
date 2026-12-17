import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateMovieDto } from './dto/create-movie.dto.js';
import { v4 as uuidv4 } from 'uuid';
import { UpdateMovieDto } from './dto/update-movie.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { MovieEntity } from './entities/movie.entity.js';
import { GenreEntity } from '../genres/entities/genre.entity.js';

@Injectable()
export class MoviesService {
  constructor(
    @InjectRepository(MovieEntity)
    private readonly movieRepository: Repository<MovieEntity>,

    @InjectRepository(GenreEntity)
    private readonly genreRepository: Repository<GenreEntity>,
  ) {}

  //Get all movies or search in movie titles with PostgresSQL full-text search
  async getAllMovies(search?: string): Promise<MovieEntity[]> {
    const terms = (search ?? '')
      .trim()
      .split(/\s+/)
      .map((term) => term.replace(/[^\p{L}\p{N}]/gu, ''))
      .filter(Boolean);

    if (terms.length === 0) {
      return this.movieRepository.find({
        relations: { genres: true },
        order: { title: 'ASC' },
      });
    }

    const tsquery = terms.map((term) => `${term}:*`).join(' & ');

    return this.movieRepository
      .createQueryBuilder('movie')
      .leftJoinAndSelect('movie.genres', 'genre')
      .where(
        `to_tsvector('simple', movie.title) @@ to_tsquery('simple', :tsquery)`,
        { tsquery },
      )
      .orderBy('movie.title', 'ASC')
      .getMany();
  }

  async getMovieById(id: string): Promise<MovieEntity> {
    const movie = await this.movieRepository.findOne({
      where: { movie_pk: id },
      relations: { genres: true },
    });

    if (!movie) {
      throw new NotFoundException('Ingen film blev fundet');
    }

    return movie;
  }

  async addMovie({
    genre_ids = [],
    ...movie
  }: CreateMovieDto): Promise<MovieEntity> {
    const genres = genre_ids.length
      ? await this.genreRepository.findBy({ genre_pk: In(genre_ids) })
      : [];

    // Every id must match an existing genre, otherwise no movie is created
    if (genres.length !== genre_ids.length) {
      throw new BadRequestException('En eller flere genrer findes ikke');
    }

    const newMovie = this.movieRepository.create({
      ...movie,
      movie_pk: uuidv4(),
      description: movie.description ?? null,
      runtime_minutes: movie.runtime_minutes ?? null,
      poster_url: movie.poster_url ?? null,
      genres,
    });

    // save() inserts the movie and its movie_genres rows in one transaction
    return this.movieRepository.save(newMovie);
  }

  async updateMovie(id: string, movie: UpdateMovieDto): Promise<MovieEntity> {
    const existingMovie = await this.movieRepository.findOneBy({
      movie_pk: id,
    });

    if (!existingMovie) {
      throw new NotFoundException('Ingen film at opdatere');
    }

    Object.assign(existingMovie, movie);

    return this.movieRepository.save(existingMovie);
  }

  async deleteMovie(id: string): Promise<void> {
    const result = await this.movieRepository.delete({
      movie_pk: id,
    });

    if (result.affected === 0) {
      throw new NotFoundException('Ingen film at slette');
    }
  }
}
