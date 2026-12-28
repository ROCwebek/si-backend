import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateMovieDto } from './dto/create-movie.dto.js';
import { randomUUID } from 'node:crypto';
import { UpdateMovieDto } from './dto/update-movie.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import { MovieEntity } from './entities/movie.entity.js';
import { GenreEntity } from '../genres/entities/genre.entity.js';
import { ReviewEntity } from '../reviews/entities/review.entity.js';

type Rating = {
  average_rating: number | null;
  review_count: number;
};

export type MovieWithRating = MovieEntity & Rating;

@Injectable()
export class MoviesService {
  constructor(
    @InjectRepository(MovieEntity)
    private readonly movieRepository: Repository<MovieEntity>,

    @InjectRepository(GenreEntity)
    private readonly genreRepository: Repository<GenreEntity>,
  ) {}

  //Get all movies or search in movie titles with PostgresSQL full-text search
  async getAllMovies(search?: string): Promise<MovieWithRating[]> {
    const terms = (search ?? '')
      .trim()
      .split(/\s+/)
      .map((term) => term.replace(/[^\p{L}\p{N}]/gu, ''))
      .filter(Boolean);

    const query = this.movieRepository
      .createQueryBuilder('movie')
      .orderBy('movie.title', 'ASC');

    if (terms.length > 0) {
      const tsquery = terms.map((term) => `${term}:*`).join(' & ');
      query.where(
        `to_tsvector('simple', movie.title) @@ to_tsquery('simple', :tsquery)`,
        { tsquery },
      );
    }

    return this.loadMovies(query);
  }

  async getMovieById(id: string): Promise<MovieWithRating> {
    const query = this.movieRepository
      .createQueryBuilder('movie')
      .where('movie.movie_pk = :id', { id });
    const [movie] = await this.loadMovies(query);

    if (!movie) {
      throw new NotFoundException('Ingen film blev fundet');
    }

    return movie;
  }

  private async loadMovies(
    query: SelectQueryBuilder<MovieEntity>,
  ): Promise<MovieWithRating[]> {
    // Aggregate before joining genres so each review counts exactly once.
    const { entities, raw } = await query
      .leftJoinAndSelect('movie.genres', 'genre')
      .leftJoin(
        (sub) =>
          sub
            .select('r.movie_fk', 'movie_fk')
            .addSelect('ROUND(AVG(r.rating), 1)::float8', 'average_rating')
            .addSelect('COUNT(*)::int', 'review_count')
            .from(ReviewEntity, 'r')
            .groupBy('r.movie_fk'),
        'ratings',
        'ratings.movie_fk = movie.movie_pk',
      )
      .addSelect('movie.movie_pk::text', 'rating_movie_id')
      .addSelect('ratings.average_rating', 'average_rating')
      .addSelect('COALESCE(ratings.review_count, 0)', 'review_count')
      .getRawAndEntities<Rating & { rating_movie_id: string }>();

    // TypeORM merges genre rows into entities, while raw retains one per genre.
    const ratings = new Map<string, Rating>();
    for (const { rating_movie_id, average_rating, review_count } of raw) {
      ratings.set(rating_movie_id, { average_rating, review_count });
    }

    return entities.map((movie) =>
      Object.assign(
        movie,
        ratings.get(movie.movie_pk) ?? {
          average_rating: null,
          review_count: 0,
        },
      ),
    );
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
      movie_pk: randomUUID(),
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
