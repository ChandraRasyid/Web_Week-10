import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { Students } from './entities/student.entity.js';

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createStudentDto: CreateStudentDto): Promise<Students> {
    try {
      return await this.prisma.student.create({ data: createStudentDto });
    } catch (error) {
      if (this.isKnownError(error, 'P2002')) {
        throw new ConflictException(`Email ${createStudentDto.email} sudah terdaftar`);
      }
      throw error;
    }
  }

  findAll(): Promise<Students[]> {
    return this.prisma.student.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<Students> {
    const student = await this.prisma.student.findUnique({ where: { id } });

    if (!student) {
      throw new NotFoundException(`Mahasiswa dengan id ${id} tidak ditemukan`);
    }

    return student;
  }

  async update(id: string, updateStudentDto: UpdateStudentDto): Promise<Students> {
    try {
      return await this.prisma.student.update({
        where: { id },
        data: updateStudentDto,
      });
    } catch (error) {
      if (this.isKnownError(error, 'P2025')) {
        throw new NotFoundException(`Mahasiswa dengan id ${id} tidak ditemukan`);
      }
      if (this.isKnownError(error, 'P2002')) {
        throw new ConflictException(`Email ${updateStudentDto.email} sudah terdaftar`);
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.student.delete({ where: { id } });
    } catch (error) {
      if (this.isKnownError(error, 'P2025')) {
        throw new NotFoundException(`Mahasiswa dengan id ${id} tidak ditemukan`);
      }
      throw error;
    }
  }

  async stats() {
    const [total, perMajor] = await Promise.all([
      this.prisma.student.count(),
      this.prisma.student.groupBy({
        by: ['major'],
        _count: { _all: true },
        orderBy: { major: 'asc' },
      }),
    ]);

    return {
      total,
      perMajor: perMajor.map((item) => ({
        major: item.major,
        count: item._count._all,
      })),
    };
  }

  private isKnownError(error: unknown, code: string): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
  }
}
