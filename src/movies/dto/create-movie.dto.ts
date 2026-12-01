import {
    ArrayUnique,
    IsArray,
    IsInt,
    IsOptional,
    IsString,
    IsUUID,
} from 'class-validator';

export class CreateMovieDto {
    @IsString()
    title: string;

    @IsInt()
    release_year: number;

    @IsOptional()
    @IsString()
    description?: string | null;

    @IsOptional()
    @IsInt()
    runtime_minutes?: number | null;

    @IsOptional()
    @IsString()
    poster_url?: string | null;

    // The genres the movie belongs to, given by their genre_pk
    @IsOptional()
    @IsArray()
    @ArrayUnique()
    @IsUUID('4', { each: true })
    genre_ids?: string[];
}