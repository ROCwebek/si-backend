import { CreateMovieDto } from "./create-movie.dto.js";
import { OmitType, PartialType } from '@nestjs/mapped-types';

// Genres can only be set when a movie is created, so genre_ids is left out here
export class UpdateMovieDto extends PartialType(
    OmitType(CreateMovieDto, ['genre_ids'] as const),
) {}
