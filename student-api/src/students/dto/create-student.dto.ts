import {
    IsString, MaxLength, MinLength, IsEmail,
} from 'class-validator';

export class CreateStudentDto {
    @IsString()
    @MinLength(3, {message: 'pendek amat pak namanya'})
    @MaxLength(100, {message: 'panjang amat pak namanya'})
    name: string;

   @IsEmail({},{message: 'gunakan format email pls (cth: @gmail.com)'})
    email: string;

    @IsString({message: 'pake format string pls'})
    @MinLength(7, {message: 'minimal 7 karakter pak'})
    major: string;
}
