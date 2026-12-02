import { PartialType } from '@nestjs/mapped-types';
import { CreateStudentDto } from './create-student.dto.js';
import {
    IsString, MinLength, IsEmail,
} from 'class-validator';

export class UpdateStudentDto extends PartialType(CreateStudentDto) {
    @IsEmail({}, {message: 'gunakan format email pls (cth: @gmail.com)'})
    email: string;

    @IsString({message: 'pake format string pls'})
    @MinLength(7, {message: 'minimal 7 karakter pak'})
    major: string;
}
